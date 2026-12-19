# Through Wild Eyes · Beta polish baseline

**Phase 0 is awaiting owner review.**

Keep the Three.js r128 game, mapped V2 world, all three rigs and five modes. Prioritise safe startup and protecting the player's existing journal. Build the missing Duck stories around the existing family encounter. Human enjoyment and physical-device performance remain open questions.

|Scope|Evidence|
|---|---|
|Revision|[`213ec766020ddfdc25254a0578778ebf2c2b8d9b`](https://github.com/jktaruc/offline-games/tree/213ec766020ddfdc25254a0578778ebf2c2b8d9b/through-wild-eyes) was both the reviewed revision and GitHub's default `main` at checkout. No intervening fixes. Branch `through-wild-eyes-beta-polish`.|
|Public comparison|[Reviewed URL](https://jktaruc.github.io/offline-games/through-wild-eyes/?v=213ec766020ddfdc25254a0578778ebf2c2b8d9b), `game.js`, `river.js` and `sw.js` returned HTTP 200. All four responses matched the checkout byte for byte, with `max-age=600`. This samples the server, excluding any particular player's browser cache.|
|Evidence boundary|Local copies, isolated browser profiles and synthetic saves. No writes to public data. The report and 12 baseline JPEGs are the only deliverables. No changes to game code, existing references, tests, cache or deployment. No before/after performance change to attribute.|
|Review inputs|[Repository rules](../../AGENTS.md), [README](../README.md), [design](GAME_DESIGN_DOCUMENT.md), [species](SPECIES_DESIGN.md), [movement](MOVEMENT_ARCHITECTURE.md), [simulation](WILDLIFE_SIMULATION.md), [assets](ASSET_MANIFEST.md), [Pip](PIP.md), [budgets](MOBILE_PERFORMANCE_BUDGET.md), [historical roadmap](DEVELOPMENT_ROADMAP.md), all 18 game scripts, HTML/CSS, [test suite](../tests/) and [benchmark media](benchmark/).|

[Five priorities](#five-priorities-ranked-by-impact) · [Mode coverage](#what-a-new-player-gets) · [Graphics](#graphics-and-startup-investigation) · [Save risks](#saves-and-offline-updates) · [Screenshots](#visual-evidence) · [Performance](#performance-baseline) · [Tests](#test-ledger) · [Checklist](#prioritised-checklist-and-stop-points)

## Five priorities, ranked by impact

1. **Prevent save loss and mixed builds.** Give any preview its own scripts, worker, cache and save key before the first shared-origin visit. Guard against older tabs replacing a newer journal. Check that a failed upgrade leaves the previous build playable offline.
2. **Get players into the world reliably.** In Phase 1 identify unavailable contexts, missing extensions, missing assets and renderer errors separately. Keep WebGL 1 Low. Save a safe checkpoint on context loss, offer a meaningful retry and explain when lowering quality cannot help. Include the two scripts that load before the progress meter.
3. **Make the first minute clear.** Recommend a short Cockatoo flight while leaving every species directly accessible. Show how to look, launch, turn, glide and reach a perch. Give Flying Fox a drop and return, Duck a paddle and dabble. Let players skip guidance, simplify the HUD or keep the current controls. Until all modes are ready, explain unavailable choices in place.
4. **Improve readability at animal height.** Preserve the existing character shapes. Compare branch framing, dark wings over water, shoreline edges, nearby tree structure and the House in matched views. Price each change in frame time and draw calls. Stop at the environmental review gate.
5. **Finish the river experience.** Carry the existing two-patch family encounter into a duck-specific life cycle, safe-water Survival and replayable river Adventures. Prove completion, descendant play, save/load and all four difficulties before calling the mode matrix complete.

The [checklist](#prioritised-checklist-and-stop-points) follows the requested phase order. Storage isolation is a prerequisite for any shared-origin preview.

## What a new player gets

A fresh profile opens **Living World**. Tapping the five mode buttons in a fresh Chromium profile produced this matrix. Twelve of fifteen combinations are selectable.

|Mode|Cockatoo|Flying Fox|Pacific Black Duck|
|---|---|---|---|
|Living World|Seeds, berries, bank drinks, rest|Nectar, fruit, pollen transfer, river skim|Paddling, five plant patches, drink, rest, duckling escort|
|Free Roam|Day flight, ground and branch landing|Dusk departure and return to hang|Swimming, dabbling, water run and splashdown|
|Adventures|Morning chorus, seven goals|Before dawn, seven goals|Hidden, no route|
|Life Story|Ten goals, family flight and descendant|Ten goals, pup care and descendant|Hidden, no story|
|Survival|Day forager, dry heat, rotating shelter|Night forager, headwinds, rotating shelter|Hidden, no river survival rules|

**Duck availability**

[`chooseMode`](../game.js) hides Duck outright. [`river.py`](../tests/river.py) actually asserts that behaviour. The help panel documents two available modes, but there is no explanation at selection. [`adventures.js`](../adventures.js) has two species' route tables, [`progression.js`](../progression.js) distinguishes field and story species, and [`survival.js`](../survival.js) looks up feeding branches, tree diets and a branch shelter. Enabling the button alone would leave invalid objectives and incomplete persistence. Introduce river events and checkpoints behind the existing guide, use explicit bed IDs and test new and pre-duck saves.

**First five minutes**

The [menu](../index.html) has strong two-animal artwork, species labels, journal, controls, sound and settings. The selected mode and contextual hints are useful, but players get neither a recommended route nor a progressive first success. A new Cockatoo sees “Hold to take off” and “Crack seeds” together. Mode names and short descriptors carry most of the explanation. [CSS](../flight.css) already handles safe-area insets and compact layouts. Left-handed controls, sensitivity, reduced sway, pointer and keyboard input, pause, map and both cameras exist. There is no optional beginner HUD. Keep the public name Cockatoo and the familiar unlabelled setting. Use Pip as the existing rig's identity.

**Documentation drift**

The README recommends “Pip” and lists only two choices. The restore warning says “both animals”. The species notes still defer flocks even though companions and foraging groups exist. Preserve dated two-species benchmarks as historical evidence. Update player-facing copy, controls, mode availability and test commands together. The current asset manifest and Phase 6 design notes already include Duck.

## Reuse and limits

|System|Keep|What remains open|
|---|---|---|
|World and rendering|[`habitat.js`](../habitat.js) consumes existing V2 park polygons, 385 × 513 terrain samples at 4 m spacing, 129 × 97 relief patch, profiles, groves, outlines and context. Geographic axes are east, up and south in metres. Shared [terrain and water](../../parramatta-park-v2/landscape.js), [trees](../../parramatta-park-v2/vegetation.js) and [heritage](../../parramatta-park-v2/heritage.js) also inform the map and contacts.|Keep mapped positions and the bounded flight area. The 24 play branches, food, roosts and five river patches are authored opportunities. Avoid claims about surveyed nests, local abundance or exact animal vision. Preserve attribution and the V2 game.|
|Movement and camera|[`motion.js`](../motion.js) integrates substeps, assisted approaches, obstacle clearance, eased camera and stem avoidance. [Profiles](../species.js) provide distinct controllers. Cockatoo has a 48 m perch search, Flying Fox a 55 m grip search and 0.34 s release. Duck accelerates through a 0.97 s water run after alignment.|Check close branches, roof and bridge approaches, low passes and turns on real touchscreens. An exact final contact doesn't guarantee the intervening motion looks natural.|
|Characters|[`coat.js`](../coat.js) shares a feather/fur atlas with vertex-colour fallback. [Cockatoo](../cockatoo.js) has a timed gaze, lids, hinged crest and feather fans. [Flying Fox](../flying-fox.js) blends pleated and extended membranes. [Duck](../duck.js) generates a small seeded atlas, articulates feet, bill and wings and creates ducklings on demand.|No evidence here warrants replacing the adult rigs. Check silhouette against foliage and dark water before changing materials. Preserve matched wing timing and existing grip offsets.|
|Living world|[`simulation.js`](../simulation.js), [foraging](../foraging.js) and [ecosystem](../ecosystem.js) already model food renewal, schedules, two foraging groups, visitor displacement, richer crops and a clock-based 90-minute rotation. Only the nearest group animates, with activity ranges of 42/62/82/98 m. Low limits companions.|Extend these decisions incrementally. Heat and headwinds mostly affect costs and crops. Full weather-driven shelter choices, deep social persistence and diverse soundscapes remain open. The local Web Audio wind, flaps, splash and call cues use one sound toggle. No new assets or rights are needed for this audit.|
|Family and replay|[Flock](../flock.js) and [family](../family.js) reuse companion rigs. Stories compress five stages and vary routes. Survival has four intensities, recovery and rotating camps. [River](../river.js) models paddle inertia, wakes, assisted water clearance, 120-minute bed renewal and two followers after the first Living World meal.|A second distinct bed earns “Family fed”. The badge persists. The active escort ends on launch, switching or reload. No duck generation, family safety decision or bank walking exists. Variation is limited by authored routes and repeating weather windows. Free Roam stays optional and pressure-free.|

## Graphics and startup investigation

|Check|Observed result and interpretation|
|---|---|
|Available graphics|Headless Chromium 156.0.8078.79 returned WebGL 2 and WebGL 1 through ANGLE/Vulkan SwiftShader, even when the explicit unsafe SwiftShader launch argument was excluded. WebGL 1 exposed both required extensions and 16 vertex attributes. The normal Chromium and WebKit 26.5 touch journeys reached flight. This host had a usable software path.|
|Unavailable graphics|With Chromium `--disable-webgl`, both context requests returned null. Choosing Cockatoo at High produced [Flight unavailable](beta-baseline/no-webgl.jpg). “Restart on Low” persisted quality 0, reloaded and reproduced the same message after reselection. Low reduces work only when the browser provides a usable context.|
|Fallback support|[`prepare()`](../game.js) requests WebGL 2 first. WebGL 1 needs `ANGLE_instanced_arrays`, `OES_element_index_uint` and ≥10 vertex attributes, then forces Low. Missing extensions and no context share one message. Older iPad detection, viewport and pointer type drive the default quality. There is no measured frame-time recommendation.|
|Downloads and renderer|The meter counts 25 payload files plus `species.js`. An 18 s timer reports delay and aborts data fetches. Dynamically inserted scripts are outside the abort signal. Abort of `relief.bin` exercises the startup error path. The same catch also handles corrupt data or renderer construction failures and suggests checking the connection. Separately blocking the initial `game.js` left a visible, inert menu with no loader or error after selection. The main timeout cannot run before bootstrap.|
|Recovery|The existing browser test dispatches a synthetic loss and checks for Retry. The handler stops play, clears `active` before the normal panel save, and has no `webglcontextrestored` restart. Retry reloads. Low saves then reloads. Visibility loss and blur normally pause and save. A real GPU reset, resource exhaustion, full retry and exact progress recovery remain unverified.|

A browser with graphics disabled can reproduce the report. No trace from the original failing Cloud Chrome session identifies its GPU, policy, extensions, driver, memory state or failed resource. Current evidence cannot assign that incident a unique cause or establish a general production failure. Preserve the single renderer. Capture the failing stage, missing capability or file and quality locally, and offer the V2 map when 3D is impossible.

## Saves and offline updates

### Current contract

- [`game.js`](../game.js) uses origin-wide localStorage key `through-wild-eyes.v2`. The envelope contains `game`, `version: 2`, `prefs`, optional `world`, `adventures` version 1 and `progression` version 1. Preferences include species, mode flags, difficulty, graphics, audio, handedness, sensitivity and reduced motion. Legacy `through-wild-eyes.v1` preferences are read without deleting the old key.
- Shared world data stores minutes, resource availability and per-animal slots with needs, visits, branch or bed, meals and pollen. Duck adds bed cooldowns and a water checkpoint `pond = [x, z, heading]`. The game uses safe contacts and route checkpoints. Arbitrary mid-air position and live followers are transient.
- Adventure records for Cockatoo and Flying Fox store a completed round or a step, seconds, distance, glide time and embedded world. Each journal stores visit IDs and action totals. Life stores a route and generation. Survival stores separate relaxed, normal, challenging and realistic records with world, distance, time, health, security, shelter, meal/drink flags, current and best days. Achievements derive from these records. Duck adds swim distance and a family flag. Retain all counters, route variants, old missing fields and previous best days.
- [`readBackup`](../progression.js) checks the game ID, versions, bounds, route and world structure with a 131,072-character limit. Replacement requires confirmation. Unknown envelope, journal or adventure versions inhibit writes. Old v2 backups without Duck are accepted. The import validator accepted a synthetic `progression.duck.family = "bad"` and the constructor only treats literal `true` as earned. A JSON parse failure at startup falls through without setting the future-format guard. Quarantine unreadable saves, validate optional fields when present, and protect the original before any replacement.

### Worker and preview isolation

[`sw.js`](../sw.js) installs **33 core requests** with reload semantics into `through-wild-eyes-12`, calls `skipWaiting()`, removes other `through-wild-eyes-*` caches and claims clients. Twelve material maps are best effort with an 11 s timeout. A clean local install held 45 entries. Fetch is cache-first within the game, V2 dependency directory and shared font, with docs excluded. Navigations are normalised to the game root. An offline request with a new `?v=` still opened the cached menu. Worker registration failures are silent. No update consent, download completeness indicator, save-before-swap handshake or one-reload guard exists. The defensive old-menu reload in [motion.js](../motion.js) covers only particular mismatches.

**Reproduced on loopback with temporary profiles and Git snapshots**

1. Seed empty caches `through-wild-eyes-beta-probe` and `twe-beta-probe`, then install the unmodified current production worker. The first was deleted, the second survived. Worker registration scope does not isolate Cache Storage or localStorage.
2. In separate clean profiles serve [`a78929a`](https://github.com/jktaruc/offline-games/commit/a78929a) (worker 10, before Duck) and [`cf48552`](https://github.com/jktaruc/offline-games/commit/cf48552) (worker 11, before the family badge). Seed 11 Cockatoo landings in each journal, save and keep the old menu open. Replace the served files with `213ec76`, request a worker update and wait for a different activated controller. Both old tabs now fetched the new river script while retaining their original page. The worker 10 menu still lacked Duck.
3. Go offline, open a second tab at the same game root with the revision query and inspect the journal. Both new tabs showed Duck and 11 Cockatoo landings. Both snapshots from the old save keys passed the import validator. Set the new family flag to true in the test journal and save. Change Graphics to Low via Settings in the original tab. **Both old tabs rewrote the shared v2 record and removed the new family field.** This demonstrates a stale-writer failure with synthetic data. Its prevalence among players is unknown.

**Release blocker**

A directory copy would also point at production CSS, bootstrap, gameplay scripts and animal atlas via [index.html](../index.html), [game.js](../game.js) and [coat.js](../coat.js). Resolve game-owned assets against the actual game directory and retain the explicit V2 paths for geography. Use a disjoint cache prefix such as `twe-beta-`, a worker scoped to the preview and a distinct beta save key. Offer an explicit copy/import into beta. Never write back to the production record. Recheck both activation orders and two tabs. Before swapping versions, detect a newer stored revision, prevent stale writes, confirm save success, activate, reload once and resume from a valid checkpoint. Test partial installs and multi-tab conflicts offline.

## Visual evidence

|Cockatoo|Flying Fox|Duck|
|:---:|:---:|:---:|
|![Cockatoo perched in front of Old Government House](beta-baseline/touch-cockatoo.jpg)|![Flying fox hanging over the river at dusk](beta-baseline/touch-fox.jpg)|![Pacific black duck among the water plants](beta-baseline/touch-duck.jpg)|

New unmodified Chromium screenshots use fresh profiles, local HTTP, service workers blocked, real menu clicks or taps and no injected simulation clock. Open Living World and choose Cockatoo, Flying Fox and Duck in turn via Pause → Animal & mode. For the family view, dabble once and rotate. Captures use CSS pixels. The desktop is 1280 × 720 at DPR 1, High. Touch emulation uses 390 × 844 at DPR 2, Medium. These are starting views, with small idle and clock differences.

|View|Desktop|Touch|Observation|
|---|---|---|---|
|Default selector|[Living World](beta-baseline/desktop-menu.jpg)|[Portrait](beta-baseline/touch-menu.jpg)|All three choices visible. Artwork depicts two. No “start here” cue.|
|Mode change|[Life Story](beta-baseline/desktop-life.jpg)|[Portrait](beta-baseline/touch-life.jpg)|Duck disappears and the other choices reflow.|
|Cockatoo|[House perch](beta-baseline/desktop-cockatoo.jpg)|[Portrait](beta-baseline/touch-cockatoo.jpg)|Feet meet the branch in the opening view. Face and feathers read clearly. The eye is drawn to both the food and flight prompts.|
|Flying Fox|[Dusk roost](beta-baseline/desktop-fox.jpg)|[Portrait](beta-baseline/touch-fox.jpg)|The foreshortened branch occupies much of the top centre. The dark body blends into the river behind it.|
|Duck|[Water level](beta-baseline/desktop-duck.jpg)|[Portrait](beta-baseline/touch-duck.jpg)|Distinctive bill and eye stripe. Sparse near shore and abrupt changes of bank colour. [Landscape family](beta-baseline/touch-family-landscape.jpg) shows two followers, one partly masked by the parent.|

**High desktop texture caveat**

The desktop frames show unusually flat ground and water. A repeat High session, used here for the three desktop animal views, reported a width of **1 pixel** for `park.nature.water.material.uniforms.ripples.value.image` at every capture. V2 [pixels()](../../parramatta-park-v2/landscape.js) starts with a neutral pixel and allows 9 s for optional maps. The grass map supplies water detail. The server logged successful material responses, yet the placeholder remained on this busy software renderer. The touch shots show textured surfaces. Treat this as a degraded-material baseline. Check decode, scheduling, timeout and upload independently before judging High on hardware. Do not block startup on optional maps.

### Existing benchmark review

Reviewed the 56 stored JPEGs as a contact sheet, selected gameplay frames at larger scale, and sampled all four clips. The [7 s idle followed by launch](benchmark/pip.mp4) shows a raised and folding crest, then take-off around 7.1 s. [Flight](benchmark/flight.mp4) shows a drop and bank, a narrow dark silhouette over water and the return to the underside of the branch before the daylight House flight. The [slow wing cycle](benchmark/wingbeat.mp4) and rig tests show both wings moving together. [Duck](benchmark/duck.mp4) shows a tail-up dabble around 1 s, wake, water run at 5.6 s and landing approach around 9.9 s. These are fixed-clock videos. They cannot establish input latency or device FPS.

### Repeatable contrast check

In the 704 × 396 [fox glide](benchmark/fox-glide.jpg), two 9 × 9 wing samples centred at (290,184) and (414,184) gave **1.08:1 and 1.16:1** against water 30 pixels above each. The [cockatoo glide](benchmark/cockatoo-glide.jpg) at the same x positions and y = 206 gave 5.46:1 and 3.75:1 against its different daylight backdrop. Decode sRGB, average linear Rec. 709 luminance in each square and divide the lighter mean plus 0.05 by the darker mean plus 0.05. These samples explain why the fox can become hard to see. They are scene-specific diagnostics, with no universal pass mark. Recheck the [night family](benchmark/progress-fox-pair.jpg) on a dim phone as well.

### Future visual gate

Lock camera, species, pose, light, quality, texture readiness and clock before editing. Pair the [perch](benchmark/cockatoo-contact.jpg), [House flyover](benchmark/cockatoo-glide.jpg), [dusk grip](benchmark/fox-contact.jpg), [river glide](benchmark/fox-glide.jpg), [swim](benchmark/duck-swim.jpg), [feed](benchmark/duck-dabble.jpg), [family](benchmark/ducklings.jpg) and a Low mobile frame. Capture a matched Low frame and a bank-side feeding angle before that pass. Leave today's references intact. Review moving contacts alongside stills. Owner review is required after Phase 4.

## Performance baseline

One isolated cold [Chromium launch](../tests/cold.py) per animal. The 390 × 844 touch viewport at DPR 3 used a 458 × 992 Medium buffer. CDP simulated 10 Mbit/s down, 2 Mbit/s up and 80 ms latency. HTTP cache disabled and worker blocked. All three selected by touch and reached Gliding after a launch. Each sample reported 2,469,293 encoded resource-body bytes by the end of the measurement.

|Animal|Navigation to first HUD state|Draw calls|Triangles|10-interval callback rate|
|---|---:|---:|---:|---:|
|Cockatoo|4.915 s|34|120,068|3.08 Hz|
|Flying Fox|4.156 s|29|96,247|1.69 Hz|
|Duck|5.139 s|24|76,609|1.73 Hz|

This measures the HUD mutation, including selection, before proof of presentation or first useful input. Duck exceeded five seconds once. Software rendering, a sample of one and a ten-interval callback window cannot certify performance or establish a regression. Current Medium duck water run and glide frames cost 42 draws each in Chromium, at 147,341 and 140,825 triangles respectively. Low WebGL 1 tablet emulation recorded 39/127,135 and 38/127,127. Compare camera-matched frames only.

The [current budgets](MOBILE_PERFORMANCE_BUDGET.md) set Low/Medium/High/Ultra caps at 235k/455k/1.9M/3.6M pixels and DPR 0.8/1.18/1.6/2. Low halves both far-texture dimensions (roughly 3 vs 12 MiB RGBA before mipmaps). Reserve the near-river daylight mirror and shadow maps for High and Ultra. The controlled river test requires fewer than 65 calls. Check GPU resources against 128 MiB, including decoded textures and render targets.

### Owner hardware still needed

On iPhone 13-class Safari, measure five cold launches per species, first responsive input, ten minutes of Medium flight and swimming, sustained ≥30 FPS and p95 frame time ≤33.3 ms. On iPad mini 4 with iPadOS 15.8.7, exercise Low, rotate, background, resume, reload offline and repeat species changes. Log heating, memory trends, context resets and recovery. Check High near 60 FPS on a suitable desktop. CPU simulation cost, long frames, real GPU memory, thermal stability, physical Safari and human enjoyment are unmeasured here.

## Test ledger

**JavaScript — 37 passed, zero failed or skipped**
 From the game directory, Node 24.22.3 ran `node --test --test-isolation=none tests/*.test.js` in 2.56 s. Adventures 4, Duck 3, ecosystem 5, progression 8, simulation 5, wings and rigs 12. Adult and juvenile straight-flight mirror error was 0 mm at reported precision. Banked trim at 0.45 rad reached 32 mm for Cockatoo and 39 mm for Flying Fox. The mirror tests compare body-space tips over 180 samples.

**Browser suite — 24 of 24 configurations passed after one timed-out run was repeated, zero outstanding failures.**

Linux Playwright 1.62.0 ran against the local repository root served at `http://localhost:3000/`. Use `python tests/<script>` from the game directory with a compatible Chromium or WebKit executable. No reference-update flags. The Duck recording output went to a temporary directory. No new production diagnostics or test hooks.

|Entry point and variants|What passed|
|---|---|
|[play.py](../tests/play.py) · Chromium, WebKit|Live WebGL touch, launch, glide, grip, landing, cameras, rotation, night, save isolation, synthetic loss prompt and failed-grid/no-context fallbacks. Chromium also checked offline reload, Low, feeding and entry into all five modes using the two flying species.|
|[tablet.py](../tests/tablet.py) · Chromium forced WebGL 1, WebKit WebGL 2|Low 419 × 559 drawing buffer with a Safari 15-style desktop iPad user agent, portrait/landscape rotation, launch, grip, map, switching and first objective.|
|[cold.py](../tests/cold.py) · default, `--pip`, `--duck`|All launches accepted touch and reached glide. Timing remains a separate gate.|
|[river.py](../tests/river.py) · Chromium, WebKit, Chromium `--tablet` and [duck_video.py](../tests/duck_video.py)|Dabble, two ducklings, second meal, reload, steering, bridge refusal, wing symmetry, splashdown, river images and 216-frame controlled capture.|
|[visual.py](../tests/visual.py), [models.py](../tests/models.py), [mechanics.py](../tests/mechanics.py) · Chromium|11 flight reference frames, 14 model views, missing atlas fallback, keyboard and multi-touch, 24 perches, 24 grips, four roof approaches. First 0.2 s of launch changed height by +0.858 m for Cockatoo and −0.423 m for Flying Fox under the same controls.|
|[ecosystem.py](../tests/ecosystem.py), [living.py](../tests/living.py) · both engines|Visitors, flock movement, resource renewal, nectar, drinking, sleep, Free Roam and legacy preferences.|
|[adventure.py](../tests/adventure.py) · both engines, default and `--alternate`|Both species' routes, checkpoint reloads, replay and world isolation.|
|[progression.py](../tests/progression.py) · both engines|Both stories, parent reload, next generation, Survival day two, forced rescue, records and backup replacement. Chromium downloads the export. WebKit serialises the snapshot for the import check.|

An external 210 s wrapper stopped the first Chromium tablet run during concurrent desktop capture. An unchanged rerun with a 360 s ceiling passed in about 153 s. This is harness wall time, separate from startup and in-game pacing. No assertion was relaxed. The separate diagnostics reproduced the graphics, stale-write, validation and cache issues above.

Direct Chromium Adventure routes took 2m 00s (Cockatoo, 1,103 m) and 2m 29s (Flying Fox, 812 m) on the simulation clock. Alternate routes took 1m 59s (1,086 m) and 2m 07s (697 m). Test the intended pacing with new players before changing route length.

The [driver](../tests/driver.py) instruments the controller for deterministic time, disables normal frame rendering and allows explicit captures. Story, adventure, river, mechanics, ecosystem and Living World tests combine scripted inputs with accelerated or controlled state. The original play, tablet and cold runs use the real loop. Automation cannot establish how enjoyable a route is.

## Prioritised checklist and stop points

- [x] **0 · Baseline.** Establish revision, capabilities, media, risks, test results and budgets. **Stop for owner approval.**
- [ ] **1 · Startup.** Triage errors before and during loading. Test both GL versions, absent extensions, interrupted bootstrap, damaged terrain, lost/restored context and offline retry. Verify a checkpoint survives recovery. Keep the original tests passing.
- [ ] **2 · First session.** Show mode availability, recommend a first flight and give each animal an optional playable success within two minutes. Check beginner and advanced HUDs, portrait, landscape, tablet, desktop, left-handed and reduced-motion input.
- [ ] **3 · Movement.** Retain distinct controller traces, symmetry and contact checks. Compare fixed-speed clips for launch, banking, grip, family flight, skimming, paddling and splashdown. Reject major clipping.
- [ ] **4 · Environment.** Compare eight pairs and motion at equal settings. Inspect low-light separation, water, shoreline, nearby gums, grass and landmarks within budget. Limit visual iterations to three. **Stop for owner approval.**
- [ ] **5 · Ecology.** Show a bounded, deterministic response to visitors or changing resources. Verify distant actors sleep, Free Roam stays quiet and audio has documented rights.
- [ ] **6 · Duck.** Demonstrate 15/15 playable combinations, family safety and descendants, four difficulties, river routes and independent old/new backup round trips. Replace hidden-Duck test expectations with positive completion checks.
- [ ] **7 · Replay.** Compare two generations, two survival days and alternate adventures. Record meaningful different choices in playtests.
- [ ] **8 · Saves and updates.** Before any preview, prove disjoint scripts, storage, worker and caches. Replay both upgrades above, interrupted installs, invalid imports and two-tab edits. Require one reload at most, offline readiness and no production changes.
- [ ] **9 · Performance.** Collect the physical evidence above, including first input and memory across switches. Keep unverified targets open.
- [ ] **10 · QA.** Repeat the full suite and fixed images, plus structured human feedback on clarity, movement, families, replay, comfort and enjoyment.
- [ ] **11 · Beta assessment.** Verify the isolated preview online and offline with revision evidence, release notes, controls, save and licence notes and known limitations. **Stop for owner approval.** No production replacement or itch.io publication.

**Next decision** — approval for Phase 1 only. Keep development local while the same-origin storage risks remain open. Add the two-tab reproduction to future release tests before exposing any preview to production players.

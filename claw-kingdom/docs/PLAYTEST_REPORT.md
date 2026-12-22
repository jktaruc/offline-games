# Claw Kingdom 0.1.5 · Shuffled refills and buried toys

[Previous fixed bed](playtest/0.1.4/front.webp) · [Opening pile](playtest/0.1.5/new-0.webp) · [First refill](playtest/0.1.5/new-1.webp) · [Second](playtest/0.1.5/new-2.webp) · [Third](playtest/0.1.5/new-3.webp) · [Overhead](playtest/0.1.5/top.webp) · [Refill choice](playtest/0.1.5/confirm.webp)

**What to try** From the top view, turn a finger into the gap behind an upper toy. Release the stick after dropping. Pull toward an opening while the fingers touch, then inspect where the lower toy has moved. An exposed head can still have an arm trapped under a neighbour.

**When the machine refills** A cleared bed automatically reloads. Choose Pause → Refill machine → Refill for free to replace a partial pile. Keep digging preserves the current arrangement. At 12 or fewer toys the mobile hint mentions the refill action. There is no automatic reshuffle after a miss or a partial win. This lets players build on their work. A page reload deals a new pile and restores the saved book and balance.

## Designing the piles

The previous machine always presented the same 17 poses. The updated one uses 40 distinct Rapier-settled arrangements, drawn without replacement within a session. Every deal has all ten designs and seven extra copies. Positions and rotations also vary slightly per toy on each draw. The first joystick lesson chooses among eight arrangements with a visible front bear. This only selects an opening position. It does not set the outcome.

The generator simulated 428 candidates. It rejected 309 for claw clearance, 31 for continued motion, 22 for obstructed tutorial starts, 14 for losing or resetting a body, nine for insufficient layering or tilt and three near the chute lip. No grab or payout was used to accept a layout. Four passes over all 40 accepted piles left all 17 bodies in the machine with no unattended deliveries or resets. One pile needed more than 210 ticks to sleep. The local mean refill cost was about 8 ms in that Node run, including eight warm-up ticks. This is separate from rendering.

## Physical tests

Across the [80 front-toy attempts](playtest/0.1.5/front.csv), aiming at the actual centre of mass delivered the intended toy on 14/40 layouts, compared with 1/40 when aiming 30 cm right. The rails left up to 9.91 cm of error in the centred group. Each comparison uses the same settled stock, default wrist angle and no steering. These fixed targets are a positioning check, not a player win-rate estimate.

For the [buried targets](playtest/0.1.5/dig.csv), the test scanned all 40 piles. Nineteen had an upper head or torso obstructing a vertical pad path through a lower toy's head. In these cases the mass centres were at least 28 cm apart vertically. The script tracked the exact body through up to six attempts per run and stopped on delivery. It compared identical movement and turns with or without steering toward the front on drops 1 and 4. No prize was teleported or removed by the test. The [old pressure brake](playtest/0.1.5/prior.csv) was also replayed on the new layouts.

| Measure | No steering | Steering with old brake | Steering with cable relief |
| --- | ---: | ---: | ---: |
| First drop with lateral travel | 0/19 | 15/19 | 19/19 |
| First drop removed blocker or moved it at least 8.5 cm | 12/19 | 12/19 | 15/19 |
| First drop delivered the blocker | 5/19 | 8/19 | 10/19 |
| First drop cleared the line to the head | 15/19 | 17/19 | 16/19 |
| Exact buried toy delivered in up to six drops | 2/19 | 6/19 | 5/19 |

The strongest gain was control under pressure. The old brake could cancel a whole nudge. Now the cable can take up 5.5 cm when the player holds a direction against an obstruction. Horizontal travel remains capped at 15 cm. In layout 9 a nudge and a 30° turn delivered the covering rabbit, then another 30° turn freed the dog underneath on drop two. The same target took four drops with the old brake. Layout 33 went the other way. The old brake delivered the dragon in six and the new one missed it. This small comparison does not establish an improvement in overall buried-prize win rate.

Two further checks restricted cable relief to upper toys, then to upper toys only before horizontal movement began. Both retrieved 5/19 buried toys. The second moved or removed 14 blockers. Kept the pressure-based rule because it provided consistent steering without a hidden height threshold. The higher-contact flag only changes the miss hint. See [mechanical limits](PHYSICS_DESIGN.md).

## Verification

* 674 controlled drops comprised 324 reference attempts, 80 front comparisons, 210 digging attempts and [60 side pushes](playtest/0.1.5/push.csv). 204 drops delivered 207 toys and 470 missed. No stuck attempts, invalid awards or recoveries observed. Reference awards matched 0.1.4 individually. The old brake, alternative implementations, setup and unit runs are excluded.
* The [packaged browser session](playtest/0.1.5/browser.csv) used ordinary joystick, key, Turn, Drop and pause controls. Read-only scene observations informed aiming. In 20 consecutive attempts there were four deliveries and 16 misses, including 11 misses in a row. Drop 20 delivered two prizes. Offline reload, free refill and one more drop brought the total to six toys in 21 drops. The interrupted next drop and browser restart preserved the book, zero tokens, Free Play and preferences. No page errors or console warnings in this session.
* 17 unit checks and 22 browser tests passed. The collection regression pins the random seed for a repeatable bear test. The 21-drop session used live randomisation. A separate developer lab check observed the final toy crossing the chute, one token spent, one book entry and a new 17-toy pile with 27 bodies and no remaining grips. The catalogue test verified the first tile, 17 new instances on confirmation, the same instances on cancellation and no balance change. The local static host returned 404 for the browser's default /favicon.ico request outside the game path. The game icon and all game files loaded.
* Visually reviewed the catalogue, four consecutive piles, the refill confirmation, the top and side views and seven screen sizes in Chromium and WebKit. The chute, controls and upper layer are visible. Front can hide the lower layer, so inspect from above or the side before nudging.
* The bundle contains 22 cached resources and 7,552,742 bytes, up 47,050 bytes. Chromium SwiftShader at 390 × 844 reached interaction in 3.96 s during concurrent tests. The first frame had 104 draws and 134,780 triangles. The reference sweep used about 0.27 ms per physics step on this busy host. Software timing does not predict phone frame rate.

**Preview decision** Keep the classic machine in player review. Check long miss sequences, clearing near the back rail, discoverability of the directional nudge and actual phone GPU cost. Human enjoyment and physical iOS and Android testing remain pending. The updated game and catalogue belong on GitHub Pages. No itch upload or secondary feature work was performed.

---


# Claw Kingdom 0.1.4 · a fuller classic machine

[Previous bed](playtest/0.1.3/front.webp) · [New bed](playtest/0.1.4/front.webp) · [Side](playtest/0.1.4/side.webp) · [Balance map](playtest/0.1.4/map.webp) · [Turn at 60°](playtest/0.1.4/turn.webp) · [Landscape](playtest/0.1.4/landscape.webp)

**What changed** The old front row left room to spare, and a pad hitting a lying plush could stop its neighbours too high to surround the toy. The cabinet now holds 17 independent toys in ten designs, with four above the lower pile. Their settled poses include upright, leaning, reclining and sideways animals. A shallower rear step and retracting open tips give the carriage clearance. The chute stays clear. The optional map shows overlapping bodies in height order with a dark balance point on sideways toys.

One loaded pad can give vertically when the plush lies near horizontal. The two other fingers can then reach farther down the exposed sides. The usual contact, pressure and load limits still apply. To reposition a toy, release the aim controls after Drop, then hold a direction as the pads touch. The carriage can travel up to 15 cm through contact and closing. A blocked mechanism stops short. Only the metal can push the toys. See [physics design](PHYSICS_DESIGN.md) for the limits and [architecture](ARCHITECTURE.md) for reproduction commands.

## Matched attempts

The comparison uses [0.1.3](https://github.com/jktaruc/offline-games/commit/933f29d01cc76ccfc80633f9187983bf42f4493e) as the baseline. Counts below are deliveries of the intended design. They describe selected poses and offsets, not expected player win rates.

| Test | 0.1.3 | 0.1.4 |
| --- | ---: | ---: |
| Upright reference, error ≤12 cm | 54/60 | 54/60 |
| Upright, over 12 through 23 cm | 11/40 | 11/40 |
| Upright, over 23 cm | 0/50 | 0/50 |
| Side start, 0° | 32/50 | 34/50 |
| Side start, 30° | 5/50 | 15/50 |
| Side start, 60° | 6/50 | 17/50 |
| Side start, 90° | 21/50 | 30/50 |
| All side starts | 64/200 | 96/200 |

The [reference sweep](playtest/0.1.4/reference.csv) preserves the original shelf height and placement. All 150 upright outcomes matched individually, including misses. This isolates the mechanism from the new arrangement. The old fixed side aim near the chute still failed 20/20 as the target rolled away. The [paired side trials](playtest/0.1.4/angles.csv) start each design on its side away from the chute, let it settle, then aim at five offsets from the measured centre of mass at four angles. The starts and rail-limited errors matched across versions. This measures a player's chance when aiming at the actual resting toy. Some toys roll onto a different face during settling.

## Turn and repositioning

Each column tests the same targets in fresh worlds, including buried toys and targets beyond the carriage limit. The second layout starts with a real bear delivery. The setup drops are excluded. Repeated designs share a book entry, so the delivery count is by design. A push into the well counts even without a lift.

| Layout | 0° | 30° | 60° | 90° |
| --- | ---: | ---: | ---: | ---: |
| Full, one aim per toy | 4/17 | 1/17 | 3/17 | 2/17 |
| Same aims with lateral input | 3/17 | 1/17 | 3/17 | 2/17 |
| After the bear, five exposed targets | 0/5 | 1/5 | 1/5 | 0/5 |

On the untouched pile the front bear came out at every angle. The sideways panda and upper frog came out only at 60° and the upper cat only at 90° for these aims. Try Turn or R to place an open finger in a gap. Blindly holding a direction can spoil a good grab. Steering moved the carriage in 39/68 tests. On 33/68 steered drops and 31/68 unsteered drops at least one toy shifted 8.5 cm or more without a delivery. The aimed toy itself shifted on 14 misses in each series.

In [60 push tests](playtest/0.1.4/push.csv), each lying toy was approached from both sides at a 24 cm offset. Inward steering moved the toy over 8.5 cm without a delivery on 10/20 attempts, versus 5/20 with no steering and 6/20 steering away. Deliveries were 3, 1 and 1 respectively. The effect was clearest with room to move. In a tight pile the player may have to free a neighbour first.

## Validation and remaining risks

* Across 324 reference, 356 side and crowded, and 60 push attempts, 276 of 740 drops delivered 278 prizes. There were 464 misses and no recorded stuck states or recoveries. The mix deliberately includes empty and obstructed drops. It is unsuitable for estimating difficulty from a single percentage.
* The [local production session](playtest/0.1.4/browser.csv) used normal keyboard and touch controls with read-only instrumentation. Twenty consecutive drops delivered a bear, two cats and a fox. Sixteen missed. The first 12 used tokens, followed by Free Play. Drop 9 used the full steering distance. An offline replay added a second bear. Reconnection, interrupting the next attempt and a browser restart preserved all five and the settings. No console errors or warnings. Timed input on the software renderer sometimes overshot the planned target. The target labels record intended designs and may refer to another copy.
* All 14 Vitest checks and 20 Playwright tests passed, including graphics failure, touch cancellation, save conflicts, updates and offline replay. Inspected Chromium and WebKit captures at 375 × 667, 390 × 844, 430 × 932, 844 × 390, 768 × 1024, 1280 × 720 and 1920 × 1080. Also reviewed the map at 667 × 375, Side and three Top angles. Controls and chute remained visible. Rear toys can be hidden in Front and outlines overlap in dense areas.
* Production has 22 cached resources totalling 7,505,692 bytes. Local Chromium SwiftShader reached interaction in 2.64 s in the session. A front frame rose from 90 draws and 87,846 triangles to 104 draws and 135,768 triangles. The reference sweep averaged about 0.12 ms per physics step on this host. Old-bed timing cannot establish phone performance on a 17-toy pile.
* **Release decision** Ready for a classic-machine preview. Human testing is still needed for steering discoverability, legibility of buried targets, long miss sequences and sustained phone performance. No human enjoyment or physical-device scores assigned. No secondary features or save migration required.

---


# Claw Kingdom 0.1.3 · classic machine playtest

**Decision** Keep the centred grab accessible. Make uneven loading matter, give players a way to work around obstacles and cut waiting after a miss. The baseline is [0.1.2](https://github.com/jktaruc/offline-games/commit/6e18e52d167683b2798857982696a291c2a981c5). The previous full review follows this update.

[Before](playtest/0.1.3/before.webp) · [Front and depth map](playtest/0.1.3/front.webp) · [Turned 30° from above](playtest/0.1.3/turn.webp) · [Phone landscape](playtest/0.1.3/landscape.webp) · [Browser drops](playtest/0.1.3/browser.csv) · [Rapier records](playtest/0.1.3/physics.csv) · [Baseline trials](playtest/physics-after.csv)

## Results

| Measurement | 0.1.2 | 0.1.3 |
| --- | ---: | ---: |
| Delivered intended prize at ≤12 cm | 54/60 | 54/60 |
| Over 12 through 23 cm | 18/40 | 11/40 |
| Beyond 23 cm | 1/50 | 0/50 |
| Mean full cycle on empty bed, 5 drops | 9.03 s | 5.77 s |
| Mean misses on full stock | 8.39 s (77) | 5.05 s (85) |
| Mean successes on full stock | 8.77 s (73) | 8.81 s (65) |

The first 150 fresh-stock trials use identical initial poses and coordinates in both builds. The error bands measure actual horizontal separation from the rigid body origin after rail clamping. The body origin and mass centre diverge when a toy tips. These are designed scenarios, not player win probabilities. Times are simulated seconds from Drop through Ready at 90 Hz. The empty machine saves 3.26 seconds per drop. In the other rows the sets of winners and misses can differ.

The first 195 fresh setups match the old suite. The 24 sequential drops reuse the same procedure, allowing the bed to evolve. The new script adds 45 rotated stress cases and 60 approaches at joystick speed. Across **324 final drops, 150 delivered a prize, 174 delivered none and 152 individual toys reached the well**. Of those drops 141 delivered the intended target. No timeout, recovery, duplicate award, out-of-bounds body, lingering grip or body-count error was flagged. The run averaged 0.239 ms per physics step on the host during concurrent testing. Browser performance needs separate measurement.

## Problems, changes and observations

- **P1 · Off-axis support.** A pinch could hold an unbalanced load too easily. The support limit now accounts for the measured distance of the centre of mass from the cable and the real hinge radius. Initial support still takes two fingers. No payout history, hidden random decision, forced drop or snap to a target. All ten toys reached the chute in the straight, accurately aimed joystick-speed series.
- **P1 · Packed prizes.** One finger could stop on a neighbour with no way to change its route. Tap Turn or press R for each 30° step. Try the three light pad dots in the gaps. The packed bear reached the chute on 0/5, 3/5, 1/5 and 1/5 drops at 0°, 30°, 60° and 90° with equal settling time. The same angles on the stocked bed at normal movement speed delivered 10/10, 7/10, 8/10 and 10/10. A turn is useful selectively. It adds no force.
- **P1 · Jammed tip.** A frog over a bear pinned a fully open finger. Slower hoisting and extra opening failed to resolve it. The suspension can now twist slightly under deep side pressure. Maximum sampled lift/transport overlap for that 90° setup fell from 132 to 66 mm in a direct placement and from 121 to 70 mm with a moving approach. Both now have an 80 mm regression guard. The displaced frog could reach the well. The bear underneath remained unawarded. A separate direct placement into a high pile still produces a brief 89 mm initial overlap. That shortcut in the test harness is more abrupt than normal movement.
- **P1 · Depth.** In Front, the ring alone was ambiguous across the three tiers. A dashed line ends at the occupied surface. The console shows an optional overhead map of the main colliders and the three pad tips. It rotates with the camera and hides in Top or during a drop. Settings control both guides. The landscape pause control needed more room beside the map, so the header now fits three controls on one row.
- **P2 · Empty travel.** On reaching lift height an empty cage opens on a direct path home. A load, including one cradled without a spring, retains the chute route. A toy that rolls into the well after being nudged still counts. A slip after transport begins still finishes the trip.

## Browser playtest

Isolated Playwright used real button taps, stick holds, arrows, WASD, R and Space. A read-only observer measured poses, visible statuses and notices. Timed key holds are imprecise under software rendering. The logs use metres, quaternions and wall-clock milliseconds. Award counts compare IndexedDB before and after each completed attempt. Aborted reload probes and automated integration cases are excluded.

| Session | Drops | With award | Without | Evidence |
| --- | ---: | ---: | ---: | --- |
| v3live0, previous Pages | 2 | 1 | 1 | Bear then deliberately dropping on the cleared spot |
| v3local, before passive wrist deflection | 25 | 5 | 20 | 24 consecutive, then an offline repeat. Six toys including the duplicate bear |
| v3final, production package | 5 | 3 | 2 | Bear, clear spot, blocked panda, turned rabbit, offline duplicate bear |

The paired cleared spot took 9.48 s on the old Pages build and 6.92 s on the final local build. The latter went straight from Lift to Return. The bear went via Carry and Release. These wall times include SwiftShader stalls. Use the simulation times above for comparisons. In the long session the rabbit missed at 17.2 cm and landed after a turn and a closer 4.5 cm retry. A late nudge sent both dog and capybara into the chute. Free Play began after token 12. Reloading offline retained the five discoveries, and an offline bear added a duplicate. An interrupted replay and browser restart preserved the settled record.

## Review and limits

- Rebuilt the subdirectory package, checked the shared touch runtime and passed 11 Vitest cases and 20 browser checks, ten each on Playwright Chromium and WebKit. Coverage includes map preference, wrist controls, layout, pointer cancellation, pause, empty and loaded paths, interrupted play, stale profile, waiting update, rendering errors and cached reloads. Used the isolated ANGLE SwiftShader renderer in Chromium. WebGL 2, Three r180, WASM and the scoped worker all initialised. The guide capture became interactive in 2.51 s with 90 draws and 87,846 triangles in the first frame. The production cache has 22 entries totalling 7,502,581 bytes.
- Reviewed screenshots across seven standard viewports and checked the guide at 667 × 375. The map makes the front row and the drop axis distinguishable even when the toy faces overlap. Its finger markers are small, especially from Side. Top gives a larger view. Compare the before and after captures above.
- A poor angle can still block an accurate drop. The sideways fixture yielded zero targets across 20 sampled poses. The test series includes a long string of misses on a rearranged bed. Test whether players recognise when to rotate, reposition a toy or target a neighbour. Continue checking clearance under the glass. A real phone and human review of comfort, perceived fairness, sustained enjoyment and sound are pending. Software frame rates cannot establish phone performance. No user rating is inferred.
- This section records the release candidate before publication. The delivery note covers the Pages revision and update from 0.1.2. The older review below refers to its own captures, fixture counts and cache IDs.

---

# Claw Kingdom 0.1.2 playtest

**Decision · keep the classic cabinet in player review.** A precise drop has a large measurable advantage. The machine, animations and animal faces read well on a phone-sized screen. Real hand comfort, perceived fairness, audio quality and 15-minute enjoyment are still open. No new game systems were added.

The baseline was [0.1.1 on Pages](https://jktaruc.github.io/offline-games/claw-kingdom/?v=27e118e15d3ef70a620a2d391f22e96650438e2c) and its matching local production files. This report covers the pre-publication tests of the candidate. Check the delivery note for post-publication verification and the exact revision served by Pages.

## Evidence and method

- [Browser attempts](playtest/browser.csv) · [before physics](playtest/physics-before.csv) · [after physics](playtest/physics-after.csv) · [browser, cache and persistence snapshots](playtest/checks.json)
- [Before captures](playtest/before) and [after captures](playtest/after) are WebP copies of actual browser frames, with separate crops for details. Local recordings and temporary browser profiles are excluded from Git.
- [First frame](playtest/after/front-390.webp) · [Side](playtest/after/side-390.webp) · [Top](playtest/after/top-390.webp) · [Orbit](playtest/after/drag.webp) · [Pinch](playtest/after/pinch.webp) · [Claw detail](playtest/after/claw-detail.webp) · [Prize bed](playtest/after/bed-detail.webp)
- [Approach](playtest/after/approach.webp) · [Close](playtest/after/closing.webp) · [Lift](playtest/after/lifted.webp) · [Slip](playtest/before/slipping-bear.webp) · [Failed delivery](playtest/before/bear-missed-chute.webp) · [Release](playtest/after/released.webp) · [Success](playtest/after/collected.webp) · [Book](playtest/after/collection-two.webp)
- [Settings](playtest/after/settings-390.webp) · [Landscape settings](playtest/after/settings-844.webp) · [Play mode](playtest/after/tokens-390.webp) · [Free Play](playtest/after/free-play.webp) · [Offline](playtest/after/offline.webp) · [Reopened](playtest/after/reopened.webp)

Isolated Playwright Chromium used ANGLE and SwiftShader with the three requested test flags. WebGL 2 reported Vulkan SwiftShader Device (Subzero). The probe checked the deployed HTML against the local release, counted WASM instantiation, verified Three revision 180, counted actual graphics calls and waited for a controlling service worker. Visual review of both initial renders preceded gameplay. No deprecation warning in those runs. No flags or new dependencies are required on players' browsers. WebKit was tested separately on Linux. All device sizes here are emulated.

**Ordinary attempts** used real stick pointer holds, taps, WASD, arrows and Space. The observer listened to Three's scene observation event, sampled displayed transforms, status changes, sound generation and IndexedDB reads. It never set a transform, state, token, outcome or game clock. Later targets on a rearranged bed used the visible scene positions for timed holds. Browser lift means a rendered origin rose over 18 cm. A fall of over 8 cm from that peak in Lift or Carry is a slip indication. It can include rotation or a prize that still reaches the well. Carry and release columns show sustained visible support. Exact finger contact data comes only from the separate simulation runs.

Browser records contain per-page times in ms, target pose [id,x,y,z,qx,qy,qz,qw], claw XYZ, horizontal error in metres, peak rise per prize, state timeline, inferred motion, actual awards, token count and anomalies. A null pose identifies an empty-space aim. The last row in each offline test starts a new clock after reload. Timed inputs ran at different rendering speeds under software load. Comparing their win rates as if hand movements were identical would be misleading.

| Run | Attempts | Deliveries | No award | Notes |
| --- | ---: | ---: | ---: | --- |
| session, local 0.1.1 | 20 | 6 | 14 | One load, six discoveries, auto Free Play after 12 |
| previous, Pages 0.1.1 | 4 | 0 | 4 | Fourth attempt entered Reset, charged once and recovered. The anomaly assertion ended this run |
| warm, Pages 0.1.1 | 4 | 1 | 3 | Online misses and offline win |
| baselineLive, Pages 0.1.1 | 4 | 3 | 1 | Two online finds and a duplicate bear offline |
| retake, local 0.1.2 | 6 | 3 | 3 | Bear and rabbit, three misses and an offline duplicate |
| Total logged before publication | 38 | 13 | 25 | 32 baseline and 6 candidate. No extra counts for integration tests or lab trials |

## Initial assessment and targeted repairs

The following priorities were set from the original captures, save fault test, player run and pressure measurements before editing the game.

| Priority and reproduction | Change | Result |
| --- | --- | --- |
| P0 · Corrupt a versioned primary record in a disposable profile, keep its valid mirror and reopen the book. [12 tokens, 0/10](playtest/before/damaged-primary.webp) persisted over the mirror | `src/save.ts` validates both records before migration and reads them in one transaction. An older tab cannot replace newer career data during a settings save | [7 tokens, 2/10](playtest/after/damaged-primary.webp) with two foxes and one panda survived another write. Aborting an IndexedDB transaction also preserved the original. The cross-tab test rejects stale writes. Reload the stale tab to use the current record |
| P0 · One live attempt took a token on automatic Reset without delivery | `src/main.ts` tracks recovery during the current drop. Unawarded recovery leaves tokens intact. Normal unsuccessful attempts still cost one. `src/machine.ts` checks both the feet origin and centre of mass before lateral escape recovery | In the [separate invalid-transform test](playtest/controlled.json) the balance stayed 11 → 11 and [the player saw a reset message](playtest/after/recovery.webp). The original sequence did not reliably reproduce the reset, so its specific cause remains unconfirmed |
| P1 · An isolated blocked finger kept descending until a second finger or hub made contact | Stop cable feed when one pad already compresses the collider by more than 18 mm. Keep individual closure, torque and contact requirements. Move rabbit and cat forward by 45 and 58 mm for rear finger clearance | Early sampled maximum overlap fell from 270 to 64 mm. A brake alone gave the cat 0/5 aimed deliveries. Spacing restored 4/5 and all ten types remained winnable. Intersections still occur |
| P1 · The first mouse drag after a preset lost capture on focus change. Pointer mute consumed the next Space | `src/input.ts` suppresses mouse focus transfer only on hold surfaces. Pointer mute returns focus to the game. Tab activation remains native | [Stalled drag](playtest/before/drag.webp) → [same drag rotated](playtest/after/drag.webp). Sound stayed muted and Space started Drop in the regression test |
| P1 · [Top carriage obscured the target](playtest/before/top-390.webp). A generic retry and [centre banner](playtest/before/collected.webp) hid the bed | Cut away overhead hardware, smooth the target height, add a stronger ring with a front-facing projection. Show new finds, duplicate counts or contact-informed tips by the controls | [Clear Top](playtest/after/top-390.webp), [front ring](playtest/after/aim-0.webp), [no hold](playtest/after/miss.webp), [discovery](playtest/after/collected.webp). The rise and contact flags only affect feedback |
| P2 · The side header was [blank](playtest/before/side-390.webp) and the first prompt lacked a target | Reuse the marquee artwork on both ends and suggest the front bear in portrait | [Branded side](playtest/after/side-390.webp) and [first prompt](playtest/after/front-375.webp). The suggestion does not change the claw |
| P3 · More machines, room, career, challenges, management | Deferred | Stay with the current collection and single classic machine |

## Physical behaviour and skill

The repeatable [trial script](../scripts/trials.mjs) runs with Node 24 after `npm ci` via `node scripts/trials.mjs`. Save its `captures/trials.json` before comparing revisions. The same script ran on both versions. CSV poses use metres and XYZW quaternions. Error is the actual rail-limited horizontal distance to the settled body origin. Times include the full cycle at 90 Hz. `grips` records supporting fingers and `touches` samples contact counts every fourth step on awake bodies. `penetration` and `lateGap` separate early and later maximum sampled overlap. `states` gives tick offsets. The swipe of an ear or a rising foot is not sufficient evidence of a secure grip.

| Test | 0.1.1 | 0.1.2 |
| --- | ---: | ---: |
| Complete controlled drops | 219 | 219 |
| Any physical delivery / misses | 115 / 104 | 103 / 116 |
| Individual awards | 116 | 104 |
| Trials with a contact spring | 146 | 127 |
| Simultaneous toy contacts | 73 | 56 |
| Lift / transport slip indications, per toy | 15 / 8 | 6 / 16 |
| Escapes, watchdog recoveries, stuck grips or duplicate awards | 0 | 0 |
| Mean measured cost per simulation step, Node | 0.141 ms | 0.121 ms |

One rim fixture produced two different prizes in the same drop on both revisions. The test throws a second toy toward the well alongside a normal attempt. Four of five frogs reversed direction and stayed out, one fell in. These are collision tests. Exclude them from player skill estimates. The fixed timestep, not wall time, determines movement. A state watchdog and invalid-position recovery are exceptional safeguards. They are separate from the grip model.

**Target success by measured error** across the 150 stocked-bed trials per revision, including clamped settings. Groups based on measured positions differ from the five preset directions per toy.

| Distance to target | Before | After |
| --- | ---: | ---: |
| Up to 12 cm | 55/60 (91.7%) | 54/60 (90%) |
| Over 12 through 23 cm | 21/40 (52.5%) | 18/40 (45%) |
| Over 23 cm | 1/50 (2%) | 1/50 (2%) |
| Small head proxy below 23 cm radius | 19/45 (42.2%) | 22/45 (48.9%) |
| Medium from 23 to below 25 cm | 43/75 (57.3%) | 36/75 (48%) |
| Large from 25 cm | 15/30 (50%) | 15/30 (50%) |
| Below 200 g | 23/45 (51.1%) | 24/45 (53.3%) |
| 200 through 249 g | 32/60 (53.3%) | 27/60 (45%) |
| At least 250 g | 22/45 (48.9%) | 22/45 (48.9%) |

The size proxy is the main head collider. Mass and size share variation in shape, shelf, aiming error and friction. These samples cannot isolate the causal effect of mass. The original Vitest comparison reflects moderate offsets inward at a travel stop. That stricter preset comparison changed from 46/50, 25/50, 1/50 to 44/50, 16/50, 1/50 intended deliveries for centred, intermediate and wide settings. The new diagnostic grid allows clamping and reports 44/50, 28/50 and 1/50 after. These are repeatable inputs, sometimes clamped to the same coordinates. They are not a payout estimate.

| Additional setups | Before target deliveries | After target deliveries |
| --- | ---: | ---: |
| Side-lying / partially buried | 1/5 · 2/5 | 0/5 · 1/5 |
| Two close neighbours | 1/5 | 0/5 |
| Glass / beside chute | 3/5 · 5/5 | 3/5 · 4/5 |
| One toy / completely empty | 5/5 · 0/5 | 5/5 · 0/5 |
| Heavy, slick diagnostic toy | 0/5 | 0/5 |
| Same world, rearranged bed | 12/24 | 12/24 |

The buried setting also delivered a different prize once in each revision. Combined buried and neighbour target results fell from 3/10 to 1/10. This trade-off deserves manual review. Preset side grabs and tightly blocked positions remain difficult. The 24 sequential attempts kept exactly ten mechanism bodies plus one per remaining prize and left no retained grip. The 219 updated cycles cover 1,878 simulated seconds across fixtures. The continuous stress evidence is the 20-drop browser run and two 24-drop single-world runs. No claim of 15 uninterrupted wall-clock minutes on a handset.

**Fairness review.** Each pad is a kinematic capsule chain. The [force model](PHYSICS_DESIGN.md) uses at least two contact patches within 6 mm, opposing directions, contact span and surface properties. Torque yields under impulse. Support stops on excessive stretch or loss of contacts. The mass, orientation and surrounding toys act through Rapier. There is no draw, history term, proximity snap or timed slip. A body must cross below the opening to score. The only repositioning is a restock or explicit invalid-transform recovery. A controlled off-centre carry near the front glass still showed a transient 16 cm overlap in a separate replay. The sampled later-phase maximum in the comparison grid was 24 cm before and 9 cm after. These are simplified collision shapes and sampled maxima, not a guarantee of zero clipping.

## Visual and usability review

The rounded shell, stepped bed, front decals, stars, metal collars and warm LEDs sit coherently against the blurred arcade. The side marquee now shares the front identity. The cable is continuous through closure and lift, but at rest the short coil almost disappears under the carriage. High zoom intentionally crops the marquee. The frontal reflection is subtle. The side pane reads more as open space than glass. The lit chute rim and dark opening read clearly from above. The exit is a labelled panel on portrait and the status display doubles as the cabinet face on desktop. There is no animated physical collection compartment. Contact shadows help anchor seated toys. They can change abruptly at shelf edges. The blurred arcade sells the desktop setting better than the tighter portrait crop.

All ten [gallery renders](playtest/after) came from the actual GLB in the developer gallery. Compare them with the [inside view](playtest/after/bed-detail.webp), [front collider view](playtest/after/wires.webp) and [overhead collider view](playtest/after/wires-top.webp). The fleece grain, eye highlights, scarves and bows work well at this size. Most read as a seated plush range. A common large head and paw treatment reduces variety. Stitched seams remain faint and surface grain is screen-space shading. No clearly floating eyes, ears or limbs were visible in the reviewed angles. Wires cover the main masses, with simplifications on narrow details. This is a visual fit check, not an exact surface-distance test. No replacement art was warranted in this pass.

| Model | Visual review and collision caveat | Aimed deliveries after |
| --- | --- | ---: |
| [Maple Bear](playtest/after/toy-bear.webp) | Round ears, red bow, cream muzzle and foot pads make a strong first prize | 5/5 |
| [Bao Panda](playtest/after/toy-panda.webp) | Readable patches and bow, similar outline to Maple. Broad head | 5/5 |
| [Mochi Rabbit](playtest/after/toy-rabbit.webp) | Tall pink ears and flower remain identifiable behind the glass. Tips approximated by small balls | 4/5 |
| [Yuzu Fox](playtest/after/toy-fox.webp) | Cheek mask and swept tail give it character. Tail space matters when neighbours move | 3/5 |
| [Pip Frog](playtest/after/toy-frog.webp) | Raised eyes and broad smile give a distinctive low silhouette. Eye bumps participate in contact | 3/5 |
| [Cat](playtest/after/toy-cat.webp) | Stripes and whiskers separate it from the fox. Whiskers are decorative | 4/5 |
| [Biscuit Dog](playtest/after/toy-dog.webp) | Long brown ears and asymmetric patch read cleanly in isolation. Front row hides its body | 5/5 |
| [Polar Penguin](playtest/after/toy-penguin.webp) | Continuous dark hood, beak and red scarf read well. Small beak is cosmetic | 5/5 |
| [Dragon](playtest/after/toy-dragon.webp) | Horns, muzzle and wings give a recognisable outline. Horn tips lack exact contact shapes | 5/5 |
| [Sora Capybara](playtest/after/toy-capybara.webp) | Low eyes, muzzle and fruit distinguish it from the bear. Fruit has a small collision proxy | 5/5 |

**Viewport evidence.** [375 × 667](playtest/after/front-375.webp), [390 × 844](playtest/after/front-390.webp), [430 × 932](playtest/after/front-430.webp), [844 × 390](playtest/after/front-844.webp), [768 × 1024](playtest/after/front-768.webp), [1280 × 720](playtest/after/front-1280.webp), [1920 × 1080](playtest/after/front-1920.webp), [Chromium and WebKit comparison](playtest/viewport-review.webp). The full machine, joystick and Drop fit at all seven sizes with no overlap across the bed. Controls were hit-tested, menus scrolled on the short landscape viewport and camera buttons stayed reachable. The smallest desktop hints and settings version remain secondary small print. No new text setting was added. Verify text, thumb reach, notches and OS gesture bars on real hardware.

**Input.** The visual audit cycled Front, Side and Top at multiple sizes and opened settings, book and mode six times across two sizes. Right on the stick or keys maps to positive X in Front and Top and negative Z in Side, consistent with the camera projection. The timed D-key observations are in the [input trace](playtest/after/input.json). The independently exercised stick used the same axis function. Wheel zoom, orbit, pinch, pointer cancel, rotation, rapid drops, input while descending, switching views, Escape and Resume were exercised. Presets switch immediately. A touch context-menu event was cancelled, double taps left scale at 1 and no selection or scroll remained. A second headless tab did not make the first hidden. Simulated visibility changes paused the game and resumed successfully. This covers the event handler only. Long presses, true OS background suspension, vibration and screen reader use require device tests.

## First three minutes and enjoyment

In the 20-drop run a new player profile loaded straight into the cabinet. The first scripted Drop came 7.4 s after navigation, the bear was delivered before the machine was ready again at 19.4 s, and the second attempt won the panda. Eight attempts finished inside 180 s and the ninth started. Three produced a prize in that window. These timings include capture and scheduling overhead. They measure automation, not learning speed.

The strongest loop is choosing a visible target, checking depth, seeing the pads close and watching a toy move over the well. Some misses changed the next shot. The rearranged session delivered a fox while targeting the penguin and a penguin while targeting the dog. The clock and labelled phases made closure, carry, release and return traceable. The new messages separate an empty grab, contact without support and an observed lift that failed. A [controlled rise](playtest/after/bear-lift.webp), [fall](playtest/after/bear-slip.webp) and [slip explanation](playtest/after/slip-result.webp) show the same unsuccessful attempt. A contact label alone cannot explain every jam.

Three limits matter most for a human review.

1. Depth is hard to judge from Front when the rear row overlaps. Top is clearer now. Check whether children discover it and can line up the rabbit without coaching.
2. Even a clear miss runs the whole return cycle. Updated physics takes 7.19–9.51 simulated seconds before aiming time. Software-rendered wall time varies considerably. Check whether empty carries feel tedious and whether a slip looks fair, especially near glass.
3. The silhouettes, find count and duplicate quantities provide a short goal, but one layout and no use for extras give little new direction after ten finds. The coin button explains manual Free Play. Automatic Free Play prevents lockout. There is no replenishment economy in this preview.

Ask families and experienced players to try three unassisted minutes, explain a miss, find Free Play and continue for 15 minutes if they choose. Record retry choices, perceived control, frustration and what they want to collect. Automated evidence cannot establish genuine satisfaction or sustained interest.

## Saves, offline operation and performance

- Vitest passed 8/8. The existing 177 full cycles include the stocked matrix, 24 repeated and three mass/empty checks. A new regression measures deep contact at the panda. The suite also covers invalid transforms, award uniqueness, v1 migration, v2 restoration, duplicate counts and newer-save refusal. Do not add these overlapping scenarios to the comparison totals.
- Playwright passed 18/18 in 2.3 minutes, nine each in Chromium and WebKit. `WEBKIT=/workspace/wk/launch npm run browser` used a local Linux WebKit launcher. Normal environments can set `WEBKIT=1` with the matching Playwright browser installed. Chromium performed the CDP multitouch portion. Both exercised failed startup, model failures, context loss, local worker replacement, iframe, camera, storage, offline reload and focus regressions. Expected deliberate-failure diagnostics were separated from ordinary game consoles. No normal game console errors or Rapier warning appeared in the successful probes. One baseline browser assertion intentionally stopped at Reset as described above.
- The offline simulation in Playwright disabled connectivity after caching the release. Pages 0.1.1 retained nine tokens, bear and panda. Local 0.1.2 retained seven tokens, bear and rabbit. Each completed another real drop offline, loaded the model and WASM, generated audio and added one duplicate bear. The candidate went to six tokens. Reconnection, reload during the next descent and browser restart preserved that exact record and reduced motion. Unfinished drops have no charge before a delivery or normal completion. Reload restocks the bed. Storage loss at OS level and failure during the asynchronous commit itself remain real risks.
- The worker scope is `/offline-games/claw-kingdom/`, IndexedDB is `ronin.claw-kingdom` and the cache changed from `claw-kingdom-1bd2c081505b04-input2` to `claw-kingdom-982214f7ef5de6-input2`. Only the game cache prefix is cleaned on activation. The local test worker changed versions, displayed the waiting banner and reloaded once with mode intact. Browser storage is local. Two tabs do not merge changes. The older writer gets a save failure and must reload.
- The production build and scoped mobile-input sync check passed. The package has 22 cached resources totalling 7,497,195 bytes uncompressed. Precache does not include QA evidence. Resource Timing measured 6,832,594 bytes for local baseline, 6,834,743 for the candidate and 2,807,132 transferred for the original compressed Pages route, excluding navigation and worker traffic. Vite still warns about the large JS chunk which includes Rapier WASM.
- The local tracked mobile runs reached the first drawn frame and enabled controls in 2.47 s before and 2.58 s after. The old online comparison reached interactive in 2.61 s. First portrait draw went from 88 calls and 87,626 triangles to 90 calls and 87,846 triangles. The added marquee uses the same canvas texture. There were 14 tracked live textures and 3,096,576 base texels, roughly 11.8 MiB assuming four bytes per texel, excluding mipmaps, buffers and browser compositing.
- First local drop frame intervals were 117/300 ms median/p95 in the original session and 183/383 ms in the recorded retake. Recording and concurrent software load differ. Callback rates including pause were 6.3/s Chromium and 21.4/s WebKit in the integration run. **No phone FPS inference is justified.** Test GPU fill cost, high-DPR antialiasing, repeated draw calls and transparent layers first. The game has adaptive pixel ratio and no dynamic shadow pass. Keep the art quality pending hardware profiling.
- Ten active mechanism bodies and up to ten toy bodies share one world. Up to four awake toys were sampled in the updated comparison. In the uninterrupted original session the JS heap sampled at drop completion ranged from 20.9 to 32.0 MB and ended at 22.2 MB versus 29.1 MB after the first drop. Texture count held at 14. Removing an awarded body and its render objects retains the shared mesh resources for restock. Oscillators disconnect on end. No monotonic growth observed in this window. Long-run native memory and listener leak freedom are unproven.

## Review gate

These are observation-based assessments. The numeric player ratings remain pending independent review.

| Category | Before | After | Evidence |
| --- | --- | --- | --- |
| Cabinet visuals | Polished front, blank side | Cohesive side, light glass treatment | Front and side captures |
| Plush model quality | Distinct faces, similar seats | Same ten meshes, two spacings improved | Gallery and wireframes |
| Mechanical realism | Deep pad incursions | Braked descent, residual compression | Peak overlap measurements |
| Physics stability | One automatic reset observed | No reset in six local ordinary retests, 219 bounded trials | Logs, reset fixture |
| Grip believability | Blocked finger could sink | Better obstruction response, transport risk remains | Panda check and near-wall replay |
| Skill-based gameplay | 55/60 close vs 1/50 wide | 54/60 close vs 1/50 wide | Measured error bins |
| Mobile usability | Bed hidden by toast | Clearer result placement | Seven sizes in two engines |
| Camera controls | First drag lost, Top obstructed | First drag works, open Top | Event traces and captures |
| Audio and feedback | Oscillators, generic retry | Same audio, differentiated outcomes | Web Audio probe and notice log, listening pending |
| First-time experience | Generic joystick hint | Bear suggested, no scripted win | Clean profile runs |
| Collection progression | Silhouettes and counts | Discovery or duplicate visible immediately | Book and save records |
| Offline functionality | Worker and warm start work | Preserved with improved mirror recovery | Online/offline/reopen snapshots |
| Technical stability | Corrupt primary could erase mirror | Corruption and stale writer checks passed | Vitest and Playwright |
| Overall release readiness | Review preview | Improved review preview | Human, physical device and sustained performance gates open |

Next action is a real handset playtest, especially a difficult side grab, right-thumb reach, camera depth and real interruptions. Keep progression expansion paused. No paid reset, analytics or new service was introduced. Credit usage was unavailable. The measurable work included one brake experiment, one spacing refinement, two matched 219-drop comparison sets, 38 ordinary logged drops before publication, the focused fault fixtures and one full regression pass.

# Claw Kingdom · 0.1.5 · vertical slice awaiting review

Phase 0, the Milestone A physics prototype and the Milestone B first playable are implemented. See [test evidence and screenshots](TEST_REPORT.md), [architecture and commands](ARCHITECTURE.md), [physics](PHYSICS_DESIGN.md), [asset rights](ASSET_GUIDELINES.md) and [budget](CREDIT_BUDGET.md).

## 0.1.5 classic machine

[Playtest report](PLAYTEST_REPORT.md) · [Screenshots and records](playtest/0.1.5/) · [Mechanism](PHYSICS_DESIGN.md)

The Offline Games homepage now links to the game. The classic machine draws from 40 settled layouts and varies position and yaw per toy. It refills when empty or through Pause → Refill machine. Each pile has 17 toys from ten designs. A deliberate nudge can ease cable tension at a jam. Save v2, awards and grip limits are unchanged. The service worker uses `claw-kingdom-5863e705496f12-input2` with 22 files totalling 7,552,742 bytes.

All 17 unit and 22 browser tests passed. The 674 controlled drops had no recorded recovery. A blocker moved at least 8.5 cm or left the bed in 15/19 steered attempts, up from 12/19. Retrieving the exact buried toy within six attempts was still hard at 5/19, previously 6/19 with steering. The local production playtest delivered six toys across 21 drops including offline replay. Visually checked four piles and both desktop and mobile layouts. Keep Milestone B in review, especially long miss sequences and performance on real phones. Run `node scripts/dig.mjs` and `node scripts/openers.mjs` for current layouts before changing forces.

## 0.1.4 classic machine

[Playtest report](PLAYTEST_REPORT.md) · [Screenshots and records](playtest/0.1.4/) · [Side contact and steering](PHYSICS_DESIGN.md)

The classic cabinet now starts with 17 settled toys in ten designs across a stepped bed and an upper layer. Try Turn in 30° increments before dropping, then release the stick and steer during contact to move a neighbour. The optional guide shows the balance point of a lying toy. Steering uses the real fingers and stops at pressure and travel limits. Save format, collection IDs and token rules are unchanged.

All 14 unit and 20 browser checks passed. The 740 controlled attempts completed without recovery. Matched sideways deliveries rose from 64/200 to 96/200. All 150 upright reference outcomes held. The local browser session delivered four toys in 20 consecutive attempts and one more offline. Cache `claw-kingdom-b2cd8b1766ee60-input2` contains 22 resources totalling 7,505,692 bytes.

Remain in Milestone B review. Phone GPU cost is the main new risk at 135,768 front-view triangles. Check the balance map, long miss sequences, how often players discover the nudge, and side grabs near the chute with real players. The crowded tests show limited steering travel under load. Keep the original reference fixture for comparisons.

## 0.1.3 classic machine

[Playtest report](PLAYTEST_REPORT.md) · [Screenshots and records](playtest/0.1.3/) · [Load limits and empty return](PHYSICS_DESIGN.md)

Turn or R rotates the claw 30° to aim the pads into gaps. The angle persists until the player changes it or reloads. Front and Side show a live overhead map during aiming. The existing guide setting also toggles the map and dashed line. Unbalanced loads have less support and a trapped tip can deflect the wrist under pressure. An empty raised claw opens on its way straight home. Award, token and save rules are unchanged.

The production build uses `claw-kingdom-b58f4e3686f125-input2` with 22 resources and 7,502,581 bytes. All 11 Vitest and 20 Chromium/WebKit tests passed. Across 324 controlled attempts, 150 delivered at least one prize and none required a recovery. For matched stock, targets within 12 cm stayed at 54/60. The 12–23 cm group went from 18/40 to 11/40. The five empty cycles averaged 5.77 seconds, previously 9.03. The packed bear went from 0/5 at the default angle to 3/5 after a 30° turn. Seven standard sizes and 667 × 375 were inspected in software-rendered browsers.

Keep this build in player review. Check discoverability of Turn and finger markers, side-view readability, long miss sequences and phone frame pacing. Side-lying prizes are still difficult. The map omits small limbs. A late slip can still leave the claw finishing the trip to the well. No secondary systems were started.

## 0.1.2 playtest and refinement

See the [full playtest report](PLAYTEST_REPORT.md) and [captures and trial records](playtest/). The build uses cache `claw-kingdom-982214f7ef5de6-input2`. The classic cabinet now has a clearer aiming ring, side graphics, first-drag and mute fixes, more informative catches and misses, and an obstruction brake. The rabbit and cat have more clearance. Restoring the save mirror, checking for stale writers and refunding automatic resets protect the player.

Eight Vitest and 18 browser tests passed. The 219 matched candidate trials completed with no unrecovered states. Target delivery was 54/60 for up to 12 cm error and 1/50 beyond 23 cm. Local production plus baseline Pages testing logged 38 ordinary drops, including 20 consecutive. Seven viewport pairs were reviewed. The production package is 7.50 MB before compression, with 90 draws on the first Chromium portrait frame. Results are software-rendered. Verify the live revision and update path separately at publication.

Remaining risks include difficult obstructed and sideways toys, occasional pressure against glass, a baseline live reset whose precise cause was not isolated, real OS suspension, audio, texture memory on phones and interest after completing a set. The next milestone still requires human review.

## Earlier work

The 0.1.1 patch hides controls until the first frame, adds recovery guidance, updates Rapier and reduces support from unbalanced grips. The rear row sits 6 cm closer to the player so the travel stop leaves its prizes within reach. The new intermediate aim scenario captures misses the wide-offset tests overlooked. See TEST_REPORT for results. WebGL 2 is still required.

The playable preview opens directly in the classic cabinet. Move with WASD, arrows or the stick. Tap Top to check depth. Front resets. Space or Drop starts a cycle. Pause with Escape. Choose Free Play via the coin counter. The paw button opens your ten-prize record. Starter allocation is 12 tokens, then unlimited Free Play. This preview shares discoveries between modes. There is no career economy.

Production target [GitHub Pages](https://jktaruc.github.io/offline-games/claw-kingdom/). Check the Pages workflow for the SHA and compare the live worker with the locally built cache ID before claiming publication. The worker's scope and the Vite base are /offline-games/claw-kingdom/. Dev entry is play.html, packaged entry is index.html.

Stop here for review. Open gates include real phone performance, accessibility, perceived fairness, enjoyment, audio and sustained stability. Prioritise measured bottlenecks and player confusion. There is one cabinet and one starting layout. New loads restock the bed. Storage is local and single-tab. No advanced soft-body physics, secondary machines, full collection room, puzzles, progression, management or monetisation. Revisit Milestone C only after review.

# Claw Kingdom · 0.1.2 · vertical slice awaiting review

Phase 0, the Milestone A physics prototype and the Milestone B first playable are implemented. See [test evidence and screenshots](TEST_REPORT.md), [architecture and commands](ARCHITECTURE.md), [physics](PHYSICS_DESIGN.md), [asset rights](ASSET_GUIDELINES.md) and [budget](CREDIT_BUDGET.md).

## 0.1.2 playtest and refinement

See the [full playtest report](PLAYTEST_REPORT.md) and [captures and trial records](playtest/). The build uses cache `claw-kingdom-982214f7ef5de6-input2`. The classic cabinet now has a clearer aiming ring, side graphics, first-drag and mute fixes, more informative catches and misses, and an obstruction brake. The rabbit and cat have more clearance. Restoring the save mirror, checking for stale writers and refunding automatic resets protect the player.

Eight Vitest and 18 browser tests passed. The 219 matched candidate trials completed with no unrecovered states. Target delivery was 54/60 for up to 12 cm error and 1/50 beyond 23 cm. Local production plus baseline Pages testing logged 38 ordinary drops, including 20 consecutive. Seven viewport pairs were reviewed. The production package is 7.50 MB before compression, with 90 draws on the first Chromium portrait frame. Results are software-rendered. Verify the live revision and update path separately at publication.

Remaining risks include difficult obstructed and sideways toys, occasional pressure against glass, a baseline live reset whose precise cause was not isolated, real OS suspension, audio, texture memory on phones and interest after completing a set. The next milestone still requires human review.

## Earlier work

The 0.1.1 patch hides controls until the first frame, adds recovery guidance, updates Rapier and reduces support from unbalanced grips. The rear row sits 6 cm closer to the player so the travel stop leaves its prizes within reach. The new intermediate aim scenario captures misses the wide-offset tests overlooked. See TEST_REPORT for results. WebGL 2 is still required.

The playable preview opens directly in the classic cabinet. Move with WASD, arrows or the stick. Tap Top to check depth. Front resets. Space or Drop starts a cycle. Pause with Escape. Choose Free Play via the coin counter. The paw button opens your ten-prize record. Starter allocation is 12 tokens, then unlimited Free Play. This preview shares discoveries between modes. There is no career economy.

Production target [GitHub Pages](https://jktaruc.github.io/offline-games/claw-kingdom/). Check the Pages workflow for the SHA and compare the live worker with the locally built cache ID before claiming publication. The worker's scope and the Vite base are /offline-games/claw-kingdom/. Dev entry is play.html, packaged entry is index.html.

Stop here for review. Open gates include real phone performance, accessibility, perceived fairness, enjoyment, audio and sustained stability. Prioritise measured bottlenecks and player confusion. There is one cabinet and one starting layout. New loads restock the bed. Storage is local and single-tab. No advanced soft-body physics, secondary machines, full collection room, puzzles, progression, management or monetisation. Revisit Milestone C only after review.

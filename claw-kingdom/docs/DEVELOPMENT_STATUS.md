# Claw Kingdom · 0.1.1 · vertical slice awaiting review

Phase 0, the Milestone A physics prototype and the Milestone B first playable are implemented. See [test evidence and screenshots](TEST_REPORT.md), [architecture and commands](ARCHITECTURE.md), [physics](PHYSICS_DESIGN.md), [asset rights](ASSET_GUIDELINES.md) and [budget](CREDIT_BUDGET.md).

The 0.1.1 patch hides controls until the first frame, adds recovery guidance, updates Rapier and reduces support from unbalanced grips. The rear row sits 6 cm closer to the player so the travel stop leaves its prizes within reach. The new intermediate aim scenario captures misses the wide-offset tests overlooked. See TEST_REPORT for results. WebGL 2 is still required.

The playable preview opens directly in the classic cabinet. Move with WASD, arrows or the stick. Tap Top to check depth. Front resets. Space or Drop starts a cycle. Pause with Escape. Choose Free Play via the coin counter. The paw button opens your ten-prize record. Starter allocation is 12 tokens, then unlimited Free Play. This preview shares discoveries between modes. There is no career economy.

Production target [GitHub Pages](https://jktaruc.github.io/offline-games/claw-kingdom/). Check the Pages workflow for the SHA and compare the live worker with the locally built cache ID before claiming publication. The worker's scope and the Vite base are /offline-games/claw-kingdom/. Dev entry is play.html, packaged entry is index.html.

Stop here for review. Open gates include real phone performance, accessibility, perceived fairness, enjoyment, audio and sustained stability. Prioritise measured bottlenecks and player confusion. There is one cabinet and one starting layout. New loads restock the bed. Storage is local and single-tab. No advanced soft-body physics, secondary machines, full collection room, puzzles, progression, management or monetisation. Revisit Milestone C only after review.

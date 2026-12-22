# Evidence

## Phase 0

Inspected main b3f6950, the shared pointer binder, mobile registry, sync script and existing static games. No executable scene at this stage. Screenshots, gameplay scores, offline saves, performance and deployment are inapplicable. Next gate is the companion yard.

## Phase 1 · front yard

Main checks run from bantay-and-me using the static Pages layout. Rebuild with npm run build and run npm test and npm run e2e. Review the stills in evidence at native size. Test data is exposed for observation, never used to set the game state.

- Four Vitest checks cover navigation, player collisions, recall and uninterrupted affection / rest. The first collision test aimed a pixel above the bench. Moved the test path through the footprint.
- Early Playwright runs exposed an unreliable two-touch action and a blank margin after rotation. Added per-contact release, duplicate-click suppression, an immediate camera snap and a rotation assertion. A traced run sampled 30.5 browser frames per second, compared with 60.5 without tracing over 120 callbacks. Both were software-rendered headless desktop Chromium running an idle scene. They do not establish physical phone performance.
- The build reports 338 kB of compressed JS. The game reads local PNGs and fonts without remote CDNs. There is no persistent save, update path or offline entitlement at this phase.

### Developer assessment

| Question | /10 | Evidence |
|---|---:|---|
| Immediate appeal | 8 | One folded ear, bright eyes and the little heart greeting |
| Feels alive | 7 | A self-initiated sniff, settling into sleep and stretching awake |
| Reward-free contact | 8 | The player bends and Bantay shuts his eyes |
| Exploring | 4 | A short yard with two detours |
| Mystery clarity | — | No case in Phase 1 |
| Meaningful choices | 4 | Recall, sit and a game of fetch |
| Connection | 7 | Shared moments appear in the book |
| Mobile comfort | 7 | Touch emulation only |
| Child comprehension | 7 | Large illustrated buttons with labels, no child test |
| Adult atmosphere | 6 | Detailed front garden, no ambient sound yet |
| Return interest | 4 | A quiet visit is enjoyable, with few surprises on repeat |

These scores are design judgments. Check recognition, pacing and comfort with families before treating them as player evidence.

Final yard rerun passed 4/4 unit and 5/5 Playwright checks, including eight sampled frames from a running fetch (evidence/gait.png), 60.1 rAF/s. Reviewed home, portrait, landscape, bench, sleep, pet, west and fetch. Contact, curled tail and alternating paws read well enough for the street trial. The bench and foreground crown fade when obstructing an actor. Sky no longer shows at the landscape edge. Recommend one neighbourhood street. No public deployment at this gate.

## Phase 2 · Sampaguita Lane

Phase 1 baseline 02b0d88. The expanded path sweep passed. The first street test stopped at x=33 when the focused interaction disappeared. Release Talk focus on activation. The rerun walked from home to the market and the court after a conversation. Review evidence/shop.png and evidence/court.png. Revised the camera to clear more of the sign and separated the tricycle after seeing it clipped. Look for manually set shop text, hanging sachets, laundry, painted court and parked tricycle. Estimate 8/10 for a recognisable Filipino street and 7/10 for interest on foot. Same companion and input assessment as the yard. No measured physical performance or saves yet. The build carries about 340 kB of compressed JS.

Final rerun passed the street walk (31.3 s scenario). Both storefront and tricycle now read in the captures. Next gate is The Missing Slipper.

## Phase 3 · The Missing Slipper

Street baseline 25e6c10. Seven Vitest checks passed, including both investigation orders and scent overlap. The initial automated 390×844 journey took 38 seconds without reading breaks. The discovery frame hid the kitten, so the revised porch places it in a raised basket. Foreground opacity during overlap also dropped. Review evidence/scent.png, decision.png and kitten.png. Target 5–10 minutes remains unverified with a first-time player. The optional direction prompt walks to a lead when tapped. All evidence remains available after a wrong deduction. Estimate clarity 8/10, decision depth 6/10 and affection 8/10. Saves and update tests follow in the public prototype gate.

Both routes passed in Chromium (39.3 and 56.9 seconds of driven play). Repositioned Bantay for the joint discovery and repeated the food-first journey successfully. Reviewed the corrected capture showing both animals and the player. No later chapters in scope.

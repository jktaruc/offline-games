# Through Wild Eyes · Browser integration

**Local Visual Overhaul build ed58374617** · 31 December 2026

Only the sulphur-crested cockatoo and grey-headed flying-fox are playable in this edition. The other five remain on hold. This work is confined to the local branch `feature/twe-visual-overhaul-browser-integration`. Nothing was pushed, deployed or merged into main.

## What to try

- Turn on **Show climb / descend buttons** in Menu. Check both arrows while steering. Switch hands, rotate the phone and release. Neither arrow should stay pressed.
- Start a Family flight in the Field guide. Approach the marked tree with assistance on. The marker now favours a suitable grip on the requested tree. The player still needs to steer, approach and land.
- Wait for Cloud or Silk and share one portion. Return together. The route confirmation stays clear of the status panel and map even after the Family flight card closes. If social confidence improves at the same time, the message includes both results.
- Test a roof landing and a slow walk over the edge. Both animals can rest on the roof until they step off. A street-level collision still stops the animal from walking through a building.
- Switch chapters and try Look or Sniff straight away. In Night Foraging, the next pollen target should be a different, flowering, accessible tree.

## Source history

| Point | Revision |
| --- | --- |
| Original repository baseline | `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490` |
| Previous integrated preview | `1d681ab5b50ef32bdbc7432e2b439def01e226f7` · build `136e52a9a4` |
| Four new playtest commits | `0cdb51a` through `58bda28` |
| Both species can rest on roofs | `1b602f1` |
| Runtime and adaptive HUD | `b03a9b9cb40c36ea555497692f1c736594ae2f2d` · build `ed58374617` |

Rebuilding the previous handoff reproduced its preview byte for byte. The first two gameplay patches were already present. Only the four commits from `03-Browser-Fixes.patch` were imported. The overlapping import list in `game.js` retains the earlier family view, safety checks, close-up lens and new landing helper. The current runtime includes the earlier rigs, expressions, feeding and parenting work. Shared park revision `a67140162f`, shared input, other editions, schema 5 and the edition-specific storage key remain unchanged.

The build uses `tools/twe/build_visual_living.py`. Preserve the sibling park directory. In a fresh checkout, rebuild to an empty directory to get a consistent stamp and worker. For a rollback use the previous integration revision and rebuild it separately. Leave existing player storage and other editions’ caches alone.

## Evidence

The test profile is disposable. These checks use simulated viewports. The fixed-step progression runs use the initial sky reflection to reduce software-rendering cost across clock jumps. This test option leaves the installed game and simulation unchanged. The game uses its normal reflection updates when launched.

| Test | Result |
| --- | --- |
| Node | 82 passed. The suite includes save migrations, story restoration, landing, rooftop edges, parenting, motion and facial expressions. |
| Existing save | Schema 5 round trip from the original build to this one and back. Both records, progress, settings, stored positions and unrelated keys survived. |
| Chromium 158 with WebGL 2, Low | 26 menu launches, four multi-touch sequences and 24 layout cases passed. Both animals used each handedness at 320 × 568, 375 × 667, 390 × 844, 667 × 375, 844 × 390 and 1280 × 720 with enlarged text and altitude controls. |
| Two family flights | Stepped control inputs to food and back home, a real Share tap, the trip cleared and the friend remembered the route. Both confirmations cleared the map and status panels at 390 × 844. Silk also triggered a social level-up. |
| Stories and Life Story | Both opening stories and all ten Life Story chapters completed on the assisted rerun. |
| Offline launch | Fresh tab with server stopped and context offline. All 183 requested resources were available. Both 3D Story openings, the river adventure and two five-phase guided tours passed. |
| Career | Six challenges finished and recorded results. Scenarios include Flock Steward and Colony Pathfinder. |
| Other sessions | Twelve passed. Both animals covered Survival settings, journal and Sandbox, autopilot takeover, scenic waypoints, six Flight Lab rings, seeded daily retry and a new generation. Discovery coverage stops at the journal. |
| Repository input scans | All 70 tracked HTML pages classified. The 58 protected outputs were in sync. No registered HTML, input runtime or shared worker changed in this update. |
| WPE WebKit 26.5 | 30 of 30 portrait checks passed. The fixture taps through the guide and positions the player at a valid stop. It checks companion settlement, the Share hit target, correct recipient and single portion, camera framing, prop cleanup, pause, resume and the learned route for both animals. |
| Reopen saved stories | With the server stopped and the browser offline, a new tab restored both original chapter objectives and seeds from the service worker. |
| Same-tab 3D refresh | The separate reload run used normal reflection updates, stopped the server, refreshed offline and resumed both Story saves with the original seeds. |
| Targeted mobile checks | Shared input events passed in both orientations and an embedded frame. The registered Visual Overhaul entry loaded in portrait, landscape and on warm offline reload. The game corpus was scoped to this edition. |
| Local viewer | The launcher and all eight images loaded with no horizontal overflow at 320, 390 and 1280 CSS pixels wide. The separate screenshot viewer switched all six views at 320, 390 and 1200 pixels. |

## Reading the evidence

- `proof/before` contains two return screenshots from the first merge and the intermediate compact-layout results. The first implementation still overlapped a prompt at 320 × 568 and the left action row at 667 × 375. The final layout run in `proof/all/layout-test.json` checks the visible toast, instruction, objective, buttons and status areas together. When space runs out, the tiny layout temporarily folds secondary headings, retaining the requested action, bearing, warning and needs bars.
- `proof/all` is the **first** combined run on this runtime. Touch controls, family flights and mode launches passed. It stopped at the story assertion after recording three incomplete scenarios. The player fixture could startle a bird by sitting on its perch, leave the flock behind by jumping straight to the next lawn or drift onto the bank when positioned at the river edge.
- `proof/progression` is the fresh-profile rerun after test-only commit `bdaef9a`. The pilot picks a separate perch, flies toward the feeding lawn before waiting for followers, and starts a skim inside a clear reach. These tests may set up positions, time, seeds, chapter starts and targets directly, including a landing at the lawn if required. No completion predicate, progress requirement or success assertion was removed. The game’s own completion screens and save records determine the result.
- `proof/adventures` contains the cold offline cache inspection and tours. Older references in the source tree describe their respective builds. Use the current package logs when evaluating this integration.

## Limits

This is a local review of the two flyers. Assisted runs show that the checked objectives and controls work under the recorded conditions. They do not establish that every flight is easy to discover or complete by hand. Physical iPhone, Android, iPad, installed PWA, battery, sustained frame pacing and real GPU memory still need hardware review. The prior exception for iPad mini 4 with Safari 15 applies only to this edition. The mobile graphics selection, WebGL fallback, High and Ultra presets and photo lens are retained. The current browser runs used Low. The earlier four-preset comparisons are historical and were not repeated for this patch.

For source rollback and playback follow the package README. Run the browser checks in a disposable test profile against a fresh build. The packaged tools give the commands. Use a separate evidence folder per run.

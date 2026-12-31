# Through Wild Eyes · Family Flights integration

**Local review build 136e52a9a4.** The Visual Overhaul branch now combines the animated models with Living Wild and Family Flights. It is ready to try locally. Physical device acceptance and publication are pending. The public game, main branch and other previews remain unchanged.

## Source and rollback points

The local integration owner worked in a separate checkout of `jktaruc/offline-games` on `feature/twe-visual-overhaul-integration`. Only this owner edited shared game interfaces after the stream checkpoints. The two earlier reports in this folder describe their separate handoffs. Their statements about pending integration and their old build commands apply to those snapshots. This file describes the combined preview.

| Checkpoint | Local commit | Validation |
| --- | --- | --- |
| Agreed baseline | `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490` | Visual Overhaul `ffbb1ae271`, park `a67140162f` |
| Animal models | `b4af9781f830100fa33d2cc9ea5035fedb0cc8d3` | Original 8 rig tests passed |
| Living Wild | `02621329e5f8f43d3cc5ea59a880007c60eaf9f1` | 33 tests passed |
| Family Flights | `bb2804a975fdc0396bbc9c9a1e5c0a1109df1774` | 61 tests passed, combined build `b373bb2f6d` |
| Expression work | `ca06da2bba80713ad6ef0b657d200f5fa79c1598` | 16 pose tests and a virtual 30-minute run passed |
| Family rigs and nest | `b4e6c8116af700a7cf35bdd4634a5f8b371fa1c6` | 22 rig and family tests passed |
| Meal gestures, framing and photo lens | `ee0d716879b3002b3f11fa1793278b5a93bdf338` | 75 automated tests, build `336103d81b` |
| Frozen runtime | `a67d4efdaaff261ca3142f61718626a65d9844fc` | HUD entrance and nut grip corrections, `136e52a9a4` |

Animal work fast-forwarded from the approved common baseline. The two verified gameplay patches were applied in order with their 14 commits, without conflict. The combined branch did not import an environment branch or any later external work. The final local revision including this document is in the transfer package's `proof/commits.txt`. Use a separate worktree at any checkpoint to review it. Rebuild into a new empty destination to roll the preview back. Keep the save origin separate when comparing versions.

## What to try

- In Free Roam or Survival, open **Menu → Field guide → Family flight**. Land on the selected lawn or hang in the flowering gum. Let the companion arrive, tap **Share**, then lead the pair home. The recipient gets a grass seed head or a brush of blossom. Hunger belongs to the animal eating. Sharing consumes one portion and preserves the existing route, memory and bond rules. The player dips once and turns toward the recipient. The companion takes several small bites, with the prop clearing by 1.85 seconds. Takeoff and clearing the pair interrupt the gesture.
- At the chosen hollow in the last cockatoo Life Story chapter, make three valid deliveries. The siblings take turns reaching up, receiving and swallowing. A nearby parent triggers begging. Watch the crest respond to a threat without opening the bill. Look for the shorter open-bill phase of a call, small preening nips, damped wind response in wet feathers and the staggered movement of primaries and tail. A perched gumnut follows the toes during lifting and turning.
- In flying-fox parenthood, the pup stays against the moving chest when the mother releases and catches a branch. Folded wings add clearance gradually. During the later 120 m joint flight lesson the young animal looks back less as it learns. Hang near a family member to see the closer ear turn. Look for cheek compression while chewing, ears folding during wrapped sleep, rippling between the wing spars and the head countering the body turn.
- In High or Ultra, open **Photo** and zoom in past the ordinary orbit. The depth filter uses the existing ambient occlusion depth and focuses on the head. It is present only during a close photo exposure, before the output colour pass. A frame without a valid depth texture keeps the original view. The existing capture function uses the same lens. Low and Medium retain optical zoom without this post-process.
- On narrow phones the default third-person camera eases back while the two sharing animals are seated close together. It follows the pair on the lawn or at a shared roost within 2.6 m. Manual framing, reduced motion, other cameras and the existing obstacle solver have priority. The distant scout and companions on far branches may be out of shot.

## Contracts and scope

- `cockatoo` and `flyingfox` are the only selectable animals. The other five remain on hold. No updates to their art, behaviours or selection. No change to park geometry, named landmarks, glider physics, entries for other games, the shared mobile adapter, collision geometry, or the edition's service worker.
- The two handoffs include game and movement hooks, animal rigs, family controllers, objective and menu modules, tests, and the local builder. The post-integration changes are scoped to `js/game.js`, `js/kit.js`, `js/movement.js`, `js/hud.js`, `js/camera.js`, `js/companions.js`, `js/portrait.js`, two painted models, three existing local wildlife modules, two new local wildlife modules, the family company and outing handlers, tests and this report. See `proof/changes.tsv` for exact paths from the common base.
- Optional signal fields are render-only. The lower-detail story and family rigs reuse the painted skeletons. Weather and family cues do not add save fields or change the gameplay collision envelope. Story delivery drives the nest, and the hanging pup stays under the original mother root. The display adapter does not retarget a branch or modify the player motor. Family View reads the two positions and preserves the user's zoom.
- The key is `twe-visual-overhaul-save`, schema **5**. Existing records load with optional per-species wild fields. Earlier schema-5 progress, location and control settings survived a synthetic baseline → local → baseline round trip. Keep a backup of real progress before changing builds on the same origin. A separate localhost origin starts independently from GitHub Pages. No production saves were accessed.
- The active cache is `twe-visual-overhaul-136e52a9a4-input2`. There are 86 game modules, four game assets and 89 byte-identical shared park files, plus index, worker and manifest in the 182-file local tree. The worker's list contains 181 requests, including distinct versioned URLs. It totals **15,991,163 bytes**, up **93,179** from the original baseline and **18,764** from the merged gameplay build. On-disk preview size is **15,901,389 bytes**. The two existing GLBs remain **522,208** and **765,296** bytes. New geometry is procedural. No new runtime packages, external fetches, music, paid services or asset licences. The original assets retain their existing terms.
- The prior graphics policy waiver for the iPad mini 4 / Safari 15 release gate applies only to this edition. It leaves the automatic mobile preset choice and WebGL 2 capability fallback intact. No project-wide policy changes or additional unsupported devices are proposed.

## Evidence and limitations

The proof folder records each build separately. No earlier run is counted as a repeat on the packaged build. Linux VM tests used Node 24.24.0, Playwright 1.62.1, Chromium 158.0.8127.0 with ANGLE SwiftShader, and WPE WebKit 26.5 with software rendering. The WebKit graphics identifier is synthetic.

| Build and test | Observed result |
| --- | --- |
| `136e52a9a4` local sources and generated preview | **76/76** tests passed with no skips. Includes rig contacts, four preset branch fixtures across 100 seeds, Family flight rewards and interruptions, all Life Story checkpoint steps, isolated records, fallback and worker installation behaviour. |
| `136e52a9a4` Chromium Low | **36/36** checks at 390 × 844 and 844 × 390. Simultaneous steering and flapping, releases, camera pinch, settings, normal play, context loss, disconnected restart with both saves, and the map fallback passed. |
| `136e52a9a4` WebKit Low | **25/25** checks at 768 × 1024 and 1024 × 768. Both species flew and landed, climbed and fed. The flying-fox skimmed water. Context loss saved progress. With the HTTP server stopped, the game reopened, restored settings and both records, switched species and rendered a frame. |
| `136e52a9a4` local review | Launcher and manifest matched. All six images decoded. Chromium displayed the 12-second H.264 studio capture and the page fit 390 px and 1160 px widths. |
| `2f63d6408f` WebKit portrait | **30/30** checks at 390 × 844. Both species accepted a route, shared, paused, resumed, reached home and recorded the patch. Sixteen samples per species showed the right food only on the recipient. Both props were gone by 1.95 s. No errors or failed loads. |
| `336103d81b` Chromium mode matrix | **168/168** mode starts and actions, **16/16** assisted landings. Low, Medium, High and Ultra each exercised both species, all five Life Story chapters, Career including Flock Steward and Colony Pathfinder, daily choices, Flight Lab, tours and other existing modes. All seven selected daily seeds and target sets matched across presets. This is controlled simulation with no continuous world rasterisation. It preceded the last HUD and gumnut fixes. |
| `336103d81b` Chromium Low | **36/36** checks at 390 × 844 and 844 × 390. Includes two simultaneous fingers, look and pinch, keyboard and settings, left-handed controls, text size, scrolling, rotation, blur, cancellation and offline recovery. |
| `20979b6658` Ultra photo comparison | **4/4** Chromium checks. Lens active at maximum close-up on both heads, pixels changed, original three-pass composer restored, no WebGL or page errors. See the review page for the cockatoo comparison. |
| `2a3d8552b4` Chromium family routes | **28/28** checks. Cockatoo portrait and flying-fox landscape used the original mobile interactions. Local automation placed the player at a valid feeding spot and home. The companions navigated, landed and finished the route through their controllers. |
| `b373bb2f6d` combined starting point | **18/18** Chromium route checks. A screenshot exposed the recipient being cut off in portrait. |

A strict portrait WebKit run on `336103d81b` passed 29/30. At the start of the fade, the flying-fox toast crossed the Auto rectangle by 2 px. The correction accounts for the entrance translation, maintaining at least 8 px of clearance in the repeat. The only subsequent runtime changes from `2f63d6408f` are the gumnut attachment and its visibility during lifting. The final video uses the updated feeding take. The new regression checks the changing toe coordinate frame for the full lift, bite and release at two branch angles.

A first pup test assumed a rigid chest offset. This was reasonable for an uncovered chest but missed the folded wings. The new test measures the independent twist after allowing for 24 mm of intentional clearance and 0.09 radians of tilt. It also limits actual motion to 6 mm and 1.5° per 60 Hz sample. Observed maxima were 5.52 mm and 1.25°. The compact fold shelters most of the pup at rest, and the body becomes visible on release.

### Rendering and device limits

| Feeding view | Submitted draw calls | Triangles |
| --- | ---: | ---: |
| Low, cockatoo before family framing, Chromium portrait | 55 | 294,635 |
| Low, cockatoo with pair and family framing, Chromium portrait | 84 | 314,846 |
| Low, cockatoo with pair, WebKit portrait | 84 | 314,846 |
| Low, flying-fox with pair, WebKit portrait | 99 | 340,412 |
| Low, flying-fox with pair, Chromium landscape | 198 | 404,541 |

On the final Low preview under concurrent software load, first readiness was 63.76 s in Chromium and 86.05 s in WebKit. Disconnected warm restarts took 33.49 s and 54.50 s respectively. Neither timing predicts a hardware launch time. The mode matrix and the mobile fixtures intentionally step gameplay and do not measure continuous rendered frame times.

These are scene counters from the browser with the three actors present. They include the world and the changed camera coverage. The cockatoo view costs 29 additional draws and 20,211 additional triangles in this example. Avoid extrapolating a per-animal cost or a hardware frame rate. Near shots, transient pop-in, branches in front of faces, the small Low food prop, and the wider phone framing still merit a device check.

The virtual 30-minute, 54,000-step expression test checked the scene graph, finite geometry and per-pose CPU time. At this stage median pose time was 0.164 ms and p95 24.146 ms under heavy shared-VM contention. Heap samples ranged from 19.37 to 35.18 MB without enforced collection. This covers the two pose controllers. It does not measure GPU frame time, uninterrupted human gameplay, thermal throttling or a physical 30-minute session. Earlier matched Medium park captures and Ultra comparisons are preserved under `proof/scenes` and described in `proof/animal-models.md`. They refer to the original animal handoff, before Family Flights. The new four-shot video is a studio animation with real game rigs. The two portrait captures use the actual park and HUD.

Real iPhone, iPad, Android, desktop GPU and standalone installed-web-app tests remain open. Verify sustained frame pacing, memory and battery for a 30-minute outing, especially a visible pair near dense trees and during weather changes. Check both thumb layouts and photo export on hardware. Confirm a user-controlled trip from takeoff to home with fresh and returning profiles. The target remains 30 fps on appropriate modern mobile presets and 60 fps on suitable desktops. No such rate is certified here.

### Final checks and rerun notes

- The final preview passed both repository coverage checks. The scan classified 70 tracked HTML files including 58 protected entries. The sync check found zero stale files. All three touch event fixtures passed, including cross-origin embedding. The actual Visual Overhaul entry loaded in portrait and landscape. The generic Chromium warm-reload fixture timed out at its 50 s readiness wait during heavy contention. It passed in a fresh session with a 120 s readiness allowance and unchanged assertions. The full-browser offline test separately disconnects the server and verifies the game itself.
- Only the changed edition received the complete focused browser gate. An exploratory pass over the 57 unrelated pages stopped after four pairs because concurrent software rendering overloaded the VM. No complete repository-wide browser pass or hosted CI result is claimed for this integration. Run the complete repository gate before any release PR.
- Manual checks before release should include real device thermal and memory behaviour, long-term save upgrades and playback, and the original five held species if they are enabled in a future edition. The published URLs were never used to serve new files.

## Reproduction

Use a clean local checkout with the shared park at the original revision. Use Node 24, Python 3 and an empty output path. The normal V3 finalizer does not build this edition.

```bash
d=through-wild-eyes-visual-overhaul
python3 tools/twe/build_visual_living.py --out ../twe-family-play
node --test --test-concurrency=2 tests/$d/*.test.mjs "$d/tests/animal-rigs.mjs" "$d/tests/cockatoo-expressions.mjs" "$d/tests/fox-expressions.mjs" "$d/tests/family-motion.mjs"
python3 tools/check-mobile-touch-coverage.py
python3 tools/sync-mobile-touch.py --check
```

The package's `tools/README.md` gives the local browser, family, matrix, photo, studio and save commands. The git bundle and combined binary patch both start at the same baseline. Apply only one transfer method. The package includes the generated preview, its exact build metadata, source change list, original test logs, screenshots and the studio video. Nothing here needs an external host to play.

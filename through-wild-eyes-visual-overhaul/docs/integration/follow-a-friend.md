# Through Wild Eyes · Follow a friend

**31 December 2026 · Visual Overhaul build 5d3ac68339 · private preview**

The sulphur-crested cockatoo and grey-headed flying-fox are the only playable species in this edition. The other five remain on hold. All changes are on the local branch `feature/twe-two-flyers-local`. There was no push, deployment, merge to main or change to the public previews.

## What changed

In Free Roam or Survival, choose **Menu → Field guide → Family flight**. Share a portion on the lawn or at a flowering gum. Return together to teach the route. Open Family flight again and choose **Follow Cloud** or **Follow Silk**. The first companion to learn a route may instead be a young animal or a parent, depending on the generation.

The companion takes off, flies in front and regroups if the player falls behind. The player still controls steering, flapping, landing and the flight home. A gold tag follows the companion when there is room on screen. The objective arrow remains available outside of camera view. Pausing, using the photo lens and danger warnings suppress the tag. The route waits when the learned spot is unsafe or depleted. Choosing an ordinary food stop is still possible. A completed guided trip earns a family journal entry.

Each family keeps a separate learned stop per companion role. A meal eaten alone no longer replaces it. A young animal’s learned route carries forward when the next generation takes over. Save schema 5 and the key `twe-visual-overhaul-save` are unchanged. Older profiles had no separate route field. Only a current companion with the existing taught milestone can inherit the last saved, species-appropriate food location. That location may differ from the original shared meal. Sharing and returning together teaches a new one.

The local launcher serves just the game and shared park over loopback. Use the same browser, host and port to recover a previous local profile. GitHub Pages storage is separate. Existing offline tabs need to close before an installed worker update takes over. The new cache is `twe-visual-overhaul-5d3ac68339-input2`. The park still uses build `a67140162f`. The animal assets, park files and shared touch library are unchanged from the previous integration.

## Test record for this build

| Check | Observation |
| --- | --- |
| Automated suite | 94 passed, zero failed or skipped. Includes new cases for companion memory, changing generations, interrupted trips, route selection and shelter. |
| Chromium 158, WebGL 2, Low | Both species shared on a first outing, came home, selected the new Follow button, landed at the same food source, shared a second portion and returned home. Each had one guided entry and no remaining trip. |
| Flight samples | Two runs measured an uninterrupted lead of 11.4 simulated seconds for Cloud and 19.8 for Silk. A sample counts when both are flying and the companion is at least two metres closer to the meal in the horizontal plane. Samples are 0.2 seconds apart. Both named tags appeared in the recorded frames. |
| Controls and messages | All 24 large-text flight layouts and all 36 homecoming layouts passed. Four touch runs covered the two species and both hands, including simultaneous steering and flapping, altitude controls, cancellation, rotation and loss of focus. |
| Offline restart | With the first tab closed, server stopped and Chromium offline, both learned locations, journal entries, Follow buttons and original story objectives and seeds returned from storage. The worker served the page with status 200. |
| WebKit | All 25 Playwright WebKit 26.5 checks passed on Low in 768 × 1024 and 1024 × 768 tablet emulation. They covered takeoff and landing, feeding, menu settings, context loss, offline reload and fallback. The offline switch checks the cockatoo’s actual saved ground position after feeding. The older test expected a perch even after the bird had moved to the lawn. |
| Save compatibility | A separate in-memory baseline → new game → baseline check preserved settings, both species, progress and locations. Only the Visual Overhaul save key was written. |

The phone checks use emulated touch and software rendering. The flight test selects standard start positions and menu actions, then supplies stick input, flapping and normal landing actions at 30 simulation steps per second. It taps Share and Follow through the browser. The player autopilot stays off. Physics, companion AI, food and rewards come from the game. The test freezes the initial sky reflection to limit software GPU work. The WebKit checks cover general play and recovery. Only Chromium was used for the new companion trips.

These results do not measure real phone frame rates, battery use, GPU limits or how easily a new player discovers the route. Physical iPhone, Android, iPad and installed PWA testing remains pending. The earlier iPad mini 4 Safari 15 exception is specific to this edition. Earlier reports describe their own builds. High and Ultra, every story chapter, and the full career matrix were outside this focused browser run.

## Reproduce the checks

Use a disposable profile. From the extracted package, the Python harness needs Playwright for Python with Chromium available. Set `TWE_CHROMIUM` if using a local binary. The second command uses Node with Playwright and its WebKit runtime installed. Give each Python run a fresh output directory.

```sh
python3 tools/browser/run.py preview ../route-proof --suite routes --reuse-reflection
node tools/mobile.cjs preview low webkit 8819 full
```

From a source worktree with Node 24 and Python 3 installed, run the following in Bash.

```sh
D=through-wild-eyes-visual-overhaul
node --test --test-concurrency=3 tests/$D/*.test.mjs $D/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
python3 tools/twe/build_visual_living.py --out ../friend-play
```

## Source transfer

The local gameplay commit is `4dfc3cf946349f3855cd18ae06185590a9686c58`. The package's proof/commits.txt lists the final documentation commit too. The package includes a Git bundle and three alternative patches. Use **one** transfer method on a clean, separate worktree.

The bundle requires the original repository history through `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490`. Set PACKAGE to the absolute path of the extracted directory. From a clone containing that history, verify the bundle and create an isolated checkout.

```sh
PACKAGE=/absolute/path/to/extracted-package
git bundle verify "$PACKAGE/companion-routes.bundle"
git fetch "$PACKAGE/companion-routes.bundle" refs/heads/feature/twe-two-flyers-local
git worktree add --detach ../twe-friend FETCH_HEAD
python3 ../twe-friend/tools/twe/build_visual_living.py --out ../friend-play
```

Alternatively, start with the matching source below. Run `git apply --check` followed by `git apply` with that same patch in the clean worktree. Apply patches to source files, never the prebuilt preview.

| Patch | Required starting point |
| --- | --- |
| from-original.patch | Original Visual Overhaul, build ffbb1ae271, commit d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490 |
| from-browser-integration.patch | Browser Integration, build ed58374617, commit 364c6f1372008d256f8a5b3890ec9129e2616aba |
| from-combined.patch | Combined, build f62a5994d7. Source reconstructed from the Family Integration checkpoint and the Combined patch, with a byte-identical preview. The isolated Combined history called this ec6e5ba9d13721d40ff2e621803237939d234bf5. |

The browser integration roof fix is retained. The Combined message checks were expanded to 36 cases. The proof folder includes the prior build’s 12 failing cases in baseline-notices for comparison. Verification checks each transfer patch against the same final source tree and rebuilds the preview from the original base. SHA256SUMS lists the package contents excluding the checksum list itself.

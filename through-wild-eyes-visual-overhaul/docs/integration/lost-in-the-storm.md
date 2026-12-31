# Lost in the Storm

**31 December 2026 · Visual Overhaul build 2735e53ab1 · Private preview**

The local branch `feature/twe-storm-family` combines Follow a Friend with Family Scouts in `d4d2192`. Commit `bf90b8ea8478dafca3189dcb162678d898fb8982` adds the rescue and social behaviour. The final commit includes these notes and a WebKit runner adjustment. See `proof/commits.txt` for the exact history. All work is local. No branch was pushed or deployed.

## What to try

Choose Free Roam for the first flight. Start **Lost in the Storm** in the Field guide with Auto off. The game places a separated companion in a nearby safe tree when the episode begins. Use the directional reply or species sense to locate them. Once you have a bearing and are within 22 metres, tap **Guide**. The companion follows under flight simulation. In the marked tree, both animals must settle under cover for 0.7 seconds before the rescue counts. A closed tree prompts a new shelter search.

The extra squall fades by 95 seconds of simulation. Take as long as you need to reach shelter. Normal Survival needs still apply. Tap the objective to pause and return through the Field guide. The two animals keep separate records. A paused rescue and a paused feeding route can coexist. The rescue stores the stage, family role, reply and tree locations. It does not record every wing position.

Settle together after the rescue. Cloud and Silk have different preferences for space and play. Wattle and Nectar also differ in how far they range. A rescue adds a family memory and changes how close the companion follows and how soon it greets you. Watch for bowing, grooming and resting. Try **Spend time together** when nearby and safe, or leave the pair alone and watch. Reduced motion softens the poses.

Only the two current flyers are playable. The shared park files match the Family Scouts preview. The game keeps schema 5 and the `twe-visual-overhaul-save` key. Browser saves are local to the origin. Use the same hostname, port and browser profile to continue local progress. Export important progress before switching between editions. Old versions may ignore new rescue data.

## Evidence in the package

| Check | Result | Files under proof |
| --- | --- | --- |
| Automated behaviour, build and rig tests | 121 passed, zero failures or skips | nodeC.log |
| Cockatoo and flying-fox rescues | Both completed in Chromium 158 and Playwright WebKit 26.5. The pair finished 1.04 m apart on the branch and 0.82 m apart hanging upside down, respectively. The journal, confidence and separate saves were checked. | flightC, webkitC |
| Earlier companion flights | Both species taught a feeding route and followed the companion. Both learned routes and story checkpoints survived an offline restart. | routesC |
| Phone controls | 24 layouts, 36 homecoming message placements and four input interruption cases passed in Chromium. | routesC/layout-test.json, notices.json and touches.json |
| Scouts and paused journeys | Both Recall buttons responded. The service worker cached 188 resources. A fresh offline tab restored the cockatoo search and feeding stop after the server stopped. Switching to the flying fox preserved both. | offlineC.json |
| Compatibility | A simulated two-species save retained baseline progress, settings and locations through a round trip from the original edition through this build and back. | save.log |
| Transfer | Each of the four patches reproduced the final Git tree. A fresh build from the original patch matched the shipped preview byte for byte. | verification.log |

The rescue runs used 390 × 844 viewports, Low graphics and software WebGL. The tests tapped real menu and action controls. A fixed-step pilot supplied flight inputs with landing assistance enabled and Auto off. The pilot reused the initial sky reflection for speed. The separate Recall and offline state test suppressed drawing after startup. Its results cover UI and persistence. Captures came from the rendered flight tests.

Physical iPhone and Android testing, installed PWA updates, actual device frame rates and human difficulty remain unverified. Try turning past a reply, circling back, interrupting a flight and resuming on your target phone before release.

## Transfer the source

The prebuilt preview runs without Git. For development, start from an offline-games clone containing original commit `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490`. Replace the package path below with the extracted folder. These commands create a separate worktree.

```bash
PACKAGE=/absolute/path/to/extracted-package
git bundle verify "$PACKAGE/storm-family.bundle"
git fetch "$PACKAGE/storm-family.bundle" refs/heads/feature/twe-storm-family
git worktree add --detach ../twe-storm FETCH_HEAD
python3 ../twe-storm/tools/twe/build_visual_living.py --out ../storm-play
```

Alternatively, apply exactly one patch to the corresponding clean source checkout using `git apply --check` first and then `git apply`. The preview folder contains the built files. Use a source checkout for patching.

| Starting edition | Build | Patch |
| --- | --- | --- |
| Original Visual Overhaul | ffbb1ae271 | from-original.patch |
| Combined | f62a5994d7 | from-combined.patch |
| Follow a Friend | 5d3ac68339 | from-follow-a-friend.patch |
| Family Scouts | 06356d2863 | from-family-scouts.patch |

## Repeat the checks

In the new source checkout, use Bash and a recent Node.js release.

```bash
D=through-wild-eyes-visual-overhaul
node --test --test-concurrency=3 tests/$D/*.test.mjs $D/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
```

From the extracted package directory, use Python 3 and Playwright with installed WebGL-capable Chromium and WebKit browsers. Choose fresh result folders. The optional TWE_CHROMIUM environment variable selects a local Chromium executable.

```bash
python3 tools/browser/storm.py preview ../storm-chrome --reuse-reflection
python3 tools/browser/storm.py preview ../storm-webkit --reuse-reflection --webkit
python3 tools/browser/run.py preview ../routes --suite routes --reuse-reflection
python3 tools/browser/offline_touch.py ../touch.json
node tools/save-compat.mjs /path/to/original-checkout preview
```

# Through Wild Eyes · Family Legacy

Private build `4cfe930cdf` of `through-wild-eyes-visual-overhaul`. See README.md in the package for launch instructions. The ZIP includes the game, its shared park, a local Python launcher, test evidence, a Git bundle and alternative source patches. No push or deployment was made.

## How the new features work

- Living Ecosystem and Growing Up with Living Wildlife are combined in local commit `9064fdc`. They shared a World Memory ancestor. The combined simulation retains weather damage, limited portions, pollen, scouting, storm rescues and neighbourhood families. Both the parent and the youngster can encounter an unsafe or depleted feeding site. Rest is blocked while family activities need attention.
- Local commit `f02ee58` adds the playable youngster and family tree. The young animal uses the existing player controls, flight model and a smaller rig. The adult waits at home and can answer the returning youngster in flight. A successful reunion on separate grips hands control back to the adult after about four seconds.
- The family tree shows recent connections. The save retains up to five generation links and eight journal entries for each species. Practice has its own dashed branch and stays outside Life Story. The existing Life Story handover is still the way to advance a generation permanently.
- Four scores are derived from the profile creation value, species and generation. Each child blends the preceding animal's scores with a second parent's generated contribution. The second parent is not a separate playable character. Curiosity, confidence, endurance and sociability affect the young flyer's senses, landing reach, energy use and range for calling the parent. The energy effect applies with needs on.
- The save key stays `twe-visual-overhaul-save` at schema 5. The game records the stage of the trip and the feeding site, then rebuilds safe positions on resume. A meal already eaten counts once. A reunion interrupted before handover needs another call. Older builds may discard new milestones if they save over the profile. Export important saves before switching versions.
- Different browser profiles, hostnames and ports keep separate saves. No personal saves were copied. The packaged game runs at the same local path as earlier private builds.

## Test evidence

The files below are under `proof`. The new journeys used a disposable profile and both playable species, the sulphur-crested cockatoo and the grey-headed flying fox.

| Check | Result | Evidence |
| --- | --- | --- |
| Node 24 | 180 regression tests plus two separate tests of airborne calls at the inherited distance threshold passed. No skips. | nodeB.log, responseB.log |
| Chromium 158, 390 × 844 | Both parents taught and shared a meal. Both youngsters flew out, ate one portion, returned, called after landing and reunited on separate grips. Both trees were checked and both youngsters released. Practice preserved the Life Story records. | legacyChromeB/legacy.json and 14 captures |
| Playwright WebKit 26.5, 768 × 1024 and 1024 × 768 | Both species completed the same sequence through release. | legacyWebKitB/legacy.json and 14 captures |
| Chromium offline | With the local server stopped, a new offline tab launched from the service worker. Both families and their scores survived. The game cache contained 195 entries. | legacyChromeB/offline.json |
| Save compatibility | Simulated shared save fields survived round trips with the original, World Memory, Lost in the Storm, Growing Up and Living Ecosystem. Other game keys were untouched. | save.log |
| Separate HTML guide | Both species and four scenes worked at each of four sizes from 320 × 568 to 1150 × 930. | guide-testB.log |
| Shared touch controls | Rapid taps, simultaneous touches, application pinch, rotation reset, callout suppression and menu editing passed in Chromium, including an embedded view. The game passed a warm offline reload. | touchB.log |
| Game controls | Both hand settings passed stick plus flap, climb and descend, cancellation, blur and rotation. All 24 combinations of species, viewport and hand setting passed the layout checks with large text. | mobileB/touches.json and mobileB/layout-test.json |
| Lawn recovery and pollination | Simulated meals produced the grazing penalty. The normal day change rotated flowering gums. The pollen reward then opened one dormant gum, bringing the count from 24 to 25. Visit new blossom targeted that exact tree with all three portions. | pollenB/conditions.json |
| Scout journeys | Wattle and Nectar each located food, returned on recall and led a second flight. The cockatoo's lawns refilled after a day. The fox's food refilled and the colony turned east on day four. | habitatJourneyB/journey.json |
| Source transfer | Each patch applied independently to its matching source tree. The original with its patch rebuilt the same preview byte for byte. | verification.log |

The browser runs used Playwright on Linux with software graphics. The guided solo tests used Low quality, Calm weather, simulated stick and flap input, touch actions and fixed time steps. The tests reused the initial sky reflection. No family milestones or animal positions were injected. The captures illustrate gameplay and do not establish phone performance. The browser runs tested calls after landing. The two additional simulation tests exercised calls in flight. The separate save test used an in-memory store.

The pollination check observes the actual change in dormant trees between the daily shift and the pollen reward. A gum that finished flowering overnight can reopen from pollen. The scout check exercises real searches and recalls with touch, advances the simulation at 30 Hz during the searches and omits WebGL draws after the title. The two habitat checks use the same packaged game.

**Device coverage**

Targets iPad mini 4. Physical-device testing is pending. Check boot, sustained performance, interruptions, touch response, heat and offline reopening on iPadOS 15.8.x, iPhone and Android. Installed PWA and itch.io testing are also pending.

## Local source transfer

You can play the built game without Git. To inspect the source, use a local offline-games clone containing commit `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490`. Run these commands from the clone root with fresh output directories. Set PACKAGE to the actual extracted folder.

```bash
PACKAGE=/absolute/path/to/extracted-package
git bundle verify "$PACKAGE/family-legacy.bundle"
git fetch "$PACKAGE/family-legacy.bundle" refs/heads/feature/twe-family-legacy
git worktree add --detach ../twe-legacy FETCH_HEAD
python3 ../twe-legacy/tools/twe/build_visual_living.py --out ../family-play
```

An alternative is to apply a single patch to a clean checkout of the matching source. Substitute the chosen name in both commands. Each patch includes the entire change from that edition. Avoid stacking them or applying them to a built preview.

```bash
git apply --check "$PACKAGE/from-original.patch"
git apply "$PACKAGE/from-original.patch"
```

| Starting edition | Build | Patch |
| --- | --- | --- |
| Original Visual Overhaul | ffbb1ae271 | from-original.patch |
| Family Scouts | 06356d2863 | from-family-scouts.patch |
| Follow a Friend | 5d3ac68339 | from-follow-a-friend.patch |
| World Memory | 90077a001d | from-world-memory.patch |
| Lost in the Storm | 2735e53ab1 | from-lost-in-the-storm.patch |
| Growing Up and Living Wildlife | 3aaf9c7bc5 | from-growing-up.patch |
| Living Ecosystem | ed7fccca1e | from-living-ecosystem.patch |

## Repeat the checks

Run the logic tests from the source checkout with Bash, Node 24 and Python 3 available. The two call tests are included when running this command on the final source.

```bash
D=through-wild-eyes-visual-overhaul
node --test --test-concurrency=3 tests/$D/*.test.mjs $D/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
```

For browser runs, use the extracted ZIP as your working directory. Install Python Playwright with Chromium and WebKit. Set TWE_CHROMIUM to a compatible Chromium executable if needed. Choose a fresh output folder per run.

```bash
python3 tools/browser/legacy.py preview ../family-chrome --reuse-reflection --offline
python3 tools/browser/legacy.py preview ../family-webkit --reuse-reflection --webkit --tablet
python3 tools/habitat/conditions.py . ../family-bloom
python3 tools/habitat/journey.py . ../family-journey
```

Run `node tools/save-compat.mjs /path/to/previous/preview preview` to compare the save readers. The earlier preview must contain the Visual Overhaul game folder.

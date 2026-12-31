# Growing Up and Living Wildlife

**Through Wild Eyes · Visual Overhaul · 31 December 2026 · Private build 3aaf9c7bc5**

The local branch `feature/twe-growing-wildlife` carries forward Family Scouts, Follow a Friend and Lost in the Storm. Commit `23c1991` integrates World Memory. Commit `8fb1d9d` adds the two new activities. All work remains local. See `proof/commits.txt` for the history and `proof/changes.tsv` for the files affected since the original build.

## Playing and saving

For a quick start, choose Free Roam with Auto off. In Menu → Field guide, choose **Growing Up → Start a practice family** or **Living Wildlife → Watch neighbours**. Both are also available in manual Survival. For a family in your own Life Story, teach the youngster you raised before advancing a generation. See README.md in the ZIP for controls and the sequence to try.

- The parent shows a feeding route, shares one portion and flies home with the learner. The young flyer must make a solo flight, land, take one portion and return before release. A real family can pass its learned route to the next playable generation. Practice leaves the Life Story and lineage intact but does use food in the world.
- An independent youngster can recognise your call, visit, then leave again. After a reunion and two independent food trips, a smaller flyer joins the family. Their landing targets use separate points on the tree. Availability of nearby grips depends on tree geometry and the graphics preset.
- One nearby parent and youngster are active for the current species. They have their own home, meals and routes. Help a calling youngster, leave them some food or take the last portion and observe the adult's reaction. The neighbour family's background meals leave player food counts intact. Distant families stop simulating.
- The game keeps schema 5 and the `twe-visual-overhaul-save` key. Each species stores its own relationships and family milestones. Flights resume from a saved stage and locations. Exact poses can change. Time away from the game does not age the family. Use the same browser, profile, hostname and port to continue. Save a backup before switching editions, since an older build may omit newer family data when it writes.

## Verification

The two browser runs use Free Roam, Low graphics and world seed 20818. An automated pilot steers and flaps at a fixed simulation step. The test taps visible actions, leaves landing assistance on and reuses the initial sky reflection to limit software rendering work. It does not reposition the flyers during the lesson. The parent stays behind for the full solo flight. The tests check a real meal, uninterrupted travel, return to a branch, release, recognition and the other species' saved state.

| Check | Evidence under proof |
| --- | --- |
| 153 automated logic, save, build and animal movement checks, all passed | nodeE.log |
| Chromium 158 at 390 × 844 with Calm weather. Both species helped a neighbour, taught the route and reunited. Both grandchildren flew in and settled on their own grips. | growChromeE/growing.json and PNG captures |
| Playwright WebKit 26.5 with default weather. The cockatoo at 768 × 1024 and flying fox at 1024 × 768 completed the same sequence through the first independent visit. | growWebKitE/growing.json and PNG captures |
| 18 game captures passed the layout checks for overlaps, hit targets, size and viewport bounds. The separate phone guide passed 24 combinations of species, scene and viewport. | growChromeE/growing.json, growWebKitE/growing.json and guide-testE.log |
| With the local server stopped, Chromium launched a fresh tab from the service worker. Both family visits, grandchildren, neighbour records and story records survived. The cache held 192 entries. | growChromeE/offline.json |
| Scout Recall worked in portrait and landscape. Paused storm and feeding routes resumed offline. This separate state and touch check suppresses scene draws after startup. | offlineE.json |
| Shared input tests covered rapid taps, simultaneous touches, in-game pinch, rotation, menus and an embedded view. The game also passed a warm offline reload. | touchE.log |
| Simulated saves carried shared fields and settings both ways between this edition and each of the original, World Memory and Lost in the Storm builds. | save.log |
| All five source patches were applied independently to their matching trees. Rebuilding from the original plus its patch reproduced the preview byte for byte. | verification.log |

These are assisted checks using software rendering on Linux. The small frame counter in the captures reflects that environment and the test driver. Actual iPhone, iPad mini 4 and Android frame rates, heat, touch feel, interruptions and offline start still need a physical device check. The long grandchild playthrough and the offline restart were tested in Chromium. WebKit was tested through the reunion.

## Source transfer

The playable preview is already built. No repository or Git commands are needed to play. To inspect the source locally, use a clone of offline-games containing commit `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490`. Run these commands from the clone's root, substituting the extracted package's absolute path. Choose fresh output directories.

```bash
PACKAGE=/absolute/path/to/extracted-package
git bundle verify "$PACKAGE/growing-wildlife.bundle"
git fetch "$PACKAGE/growing-wildlife.bundle" refs/heads/feature/twe-growing-wildlife
git worktree add --detach ../twe-growing FETCH_HEAD
python3 ../twe-growing/tools/twe/build_visual_living.py --out ../growing-play
```

Alternatively, in a clean checkout of exactly one matching source edition, use the corresponding patch instead of the bundle. Run `git apply --check "$PACKAGE/from-original.patch"` first and then `git apply "$PACKAGE/from-original.patch"`, substituting your chosen filename in both commands. Each patch includes the full change from that edition. Do not stack patches or apply them inside the built preview.

| Starting edition | Build | Patch |
| --- | --- | --- |
| Original Visual Overhaul | ffbb1ae271 | from-original.patch |
| Family Scouts | 06356d2863 | from-family-scouts.patch |
| Follow a Friend | 5d3ac68339 | from-follow-a-friend.patch |
| World Memory | 90077a001d | from-world-memory.patch |
| Lost in the Storm | 2735e53ab1 | from-lost-in-the-storm.patch |

## Repeating checks

From the source checkout with Bash, Node 24 and Python 3 available, run the following.

```bash
D=through-wild-eyes-visual-overhaul
node --test --test-concurrency=3 tests/$D/*.test.mjs $D/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
```

From the extracted ZIP with Python Playwright and its Chromium and WebKit runtimes installed, use new output directories for each run. Set `TWE_CHROMIUM` to a compatible Chromium executable if needed.

```bash
python3 tools/browser/growing.py preview ../grow-chrome --reuse-reflection --kin --offline
python3 tools/browser/growing.py preview ../grow-webkit --reuse-reflection --webkit --tablet
python3 tools/browser/offline_touch.py ../scout.json
```

To repeat the simulated save check, run `node tools/save-compat.mjs /path/to/previous/preview preview` from the extracted folder. Only a temporary in-memory store is used.

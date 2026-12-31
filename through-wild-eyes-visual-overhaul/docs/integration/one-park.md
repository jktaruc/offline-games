# Through Wild Eyes · One Park, Many Lives and Wild Instincts

Private build `fc88ccdad3` for `through-wild-eyes-visual-overhaul`. See README.md in the package for instructions. The two merged source histories are Family Legacy (`bdeb7fe`) and Living Families (`23831aa`). The local integration commit is `969aa5d`. The gameplay and tests are in `1299444`. No changes were published.

## What the park remembers

The cockatoo and grey-headed flying fox share physical changes in manual Free Roam. The daily weather and outing plans use one seed. The game keeps the day, elapsed habitat time, food quantities, recovery, storm damage, new blossom and recent human activity in `save.parkHabitat`. Entries for people last up to 24 game hours. A dog walker can resume on a matching path and a picnic can retain its crumbs while it is scheduled. An earlier sighting does not cause a person to reappear. Time does not pass in a closed browser.

Time of day remains a player preference. With Auto time, a switch between the two animals can move the view from morning to evening. A shared day and weather plan can therefore look different. Stories and challenges still set their own starts. Survival keeps a separate run. Growth, neighbours, campaign goals and the field journal remain attached to the animal.

The park keeps the last adult location and generation for each flyer and the latest greeting in each direction in `save.onePark`. A youngster's solo flight cannot replace the adult’s recorded perch. On an ordinary switch the player retains the usual spawn or saved position. The optional Visit action checks for a safe branch near the previous player first. Find lets the player fly there.

Nearby families use up to three animated animals on separate branches or suitable ground. They can relocate if the player lands on their branch, a tree closes or a disturbance reaches them. They appear near the saved sighting within 160 m and are removed beyond 185 m. This limits work on the low preset. Families can include younger generations earned in Growing Up or Life Story. Seeing visitors neither advances their story nor spends their food. They do not simulate a full second player while away.

## Instincts and access

Look checks nearby threats and feeding sites. A warning can move from the lookout to resting flock members. Sniff weighs the wind direction, remaining food and the animal’s heading. A single instanced mesh carries 54 scent particles on Low or 90 on other presets. The reduced motion setting stops their drift. The game also watches actual calls, takeoffs and barking. These cues are gameplay aids.

An optional immersive view in the Field guide hides ordinary markers, the map and secondary goals. Important warnings, family objectives and touch controls remain available. Stop tracking restores regular senses and calls. The new panels use the existing scrollable menu.

Save storage remains `twe-visual-overhaul-save`, schema 5. The two new records have independent version checks. Immersive view is saved as a setting. Unsupported future versions of park records are left intact. Earlier builds may discard newer milestones when writing. Keep an export before changing builds. No personal profiles were used or merged.

## How to read the evidence

See the ZIP’s `proof` directory. Browser checks used Playwright on Linux with software graphics and disposable profiles. The gameplay pilots used Low quality, simulated input, fixed steps and the initial sky reflection. The animal visits use the game’s Visit action. The pilots never assign family milestones or force the critters onto test poses. Results establish gameplay state and visible controls under automation. They do not measure phone frame rate or battery use.

| Check | Evidence |
| --- | --- |
| 224 Node tests covering both species, the combined family rules, sensor behaviour, visitors, save validation, habitats, stories, rigs and the offline worker | nodeE.log |
| 390 × 844 Chromium visits, both directions, Look and Sniff, Call, immersive mode and a return with the server stopped | parkChromeE/park.json and nine screenshots |
| 768 × 1024 then 1024 × 768 WebKit visits, both directions, with the same sense, greeting and immersive controls | parkWebKitE/park.json and nine screenshots |
| Playable first flights for Pip and Fig, a single portion each, calls after landing, reunion, family tree, release and offline re-entry | legacyChromeE/legacy.json and offline.json |
| Watching independent flights, neighbours, grandchildren and a second destination for both families | growingChromeC/growing.json and offline.json |
| Large text, both hand settings, six sizes and two animals, simultaneous steering and flap, climb, descent, cancellation, blur and rotation | mobileE/layout-test.json and touches.json |
| Shared mobile controls in a window and an embedded frame, including rapid taps, multitouch, app pinch, reset on rotation, menu editing and a warm reload | touchE.log |
| Simulated schema 5 saves for seven earlier builds, through the shared fields of both readers and back, with sibling game keys intact | save.log |
| All eight guide views at four sizes, including controls, keyboard access and embedded images with networking off | guideE.log |
| Nine independent source patch applications and a byte comparison with a clean rebuild | verification.log |

The watching and second-destination journey used integration build `bdba8df379`. The two later game changes cleared stale sense markers and removed a duplicate Living habitat panel. The final build checks for a single panel, verifies that the previous animal’s markers are gone, and repeats both playable solo flights. The 63 tests in merge.log were an earlier check of the integration and are not added to the final test total.

The offline visit test stopped the local server before opening a new Chromium tab. The worker had cached 202 entries. The guide still contained both greetings. The test also checked that the other animal reappeared. Save testing covers common fields and the game’s restored records. It cannot combine profiles from different browser origins.

## Devices

The browser runs used Chromium 158 and Playwright WebKit 26.5. The mobile controls were checked in Chromium. The WebKit runs covered visits in both tablet orientations. The offline tests used Chromium. Physical iPhone and Android tests, installation as a PWA, and itch.io playback remain pending. The tablet target is iPad mini 4 on iPadOS 15.8.x. Boot, sustained performance, input, heat and offline reopening still need a physical device.

## Local source transfer

You can play the built game without Git. To inspect the source, use a local offline-games clone containing commit `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490`. Run these commands from the clone root with fresh output directories. Set PACKAGE to the actual extracted folder.

```bash
PACKAGE=/absolute/path/to/extracted-package
git bundle verify "$PACKAGE/one-park.bundle"
git fetch "$PACKAGE/one-park.bundle" refs/heads/feature/twe-one-park
git worktree add --detach ../twe-one-park FETCH_HEAD
python3 ../twe-one-park/tools/twe/build_visual_living.py --out ../one-park-play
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
| Family Legacy | 4cfe930cdf | from-family-legacy.patch |
| Living Families | 3e25d02d91 | from-living-families.patch |

## Repeat the checks

Run the logic tests from the source checkout with Bash, Node 24 and Python 3 available.

```bash
D=through-wild-eyes-visual-overhaul
node --test --test-concurrency=3 tests/$D/*.test.mjs $D/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
```

For browser runs, use the extracted ZIP as your working directory. Install Python Playwright with Chromium and WebKit. Set TWE_CHROMIUM to a compatible Chromium executable if needed. Choose a fresh output folder per run.

```bash
python3 tools/browser/park.py preview ../visit-phone --reuse-reflection --offline
python3 tools/browser/park.py preview ../visit-tablet --reuse-reflection --webkit --tablet
python3 tools/browser/legacy.py preview ../solo --reuse-reflection --offline
python3 tools/browser/growing.py preview ../released --reuse-reflection --kin --families --offline
```

Use `node tools/save-compat.mjs /path/to/previous/preview preview` to compare save readers. The earlier preview must contain the Visual Overhaul game folder.

# Phase 1 playtest handoff

The branch ronin/monsterborn-phase1 starts from the public source at c7869e1. Checkpoint 5645654 precedes implementation. No engine, artwork, campaign data, form requirements or save keys were replaced. See [the roadmap](ROADMAP.md) for subsequent work.

## Play the test build

Serve the repository root with `python3 -m http.server 3000 --bind 127.0.0.1` and visit [the game](http://127.0.0.1:3000/monsterborn/). Use localhost or HTTPS for service workers. Each origin has independent storage. A separate preview will not see your GitHub Pages saves. After an update, wait for the new worker to activate and reload once.

Start a campaign. Walk southeast from the birth circle, speak to Pip, recover the rogue's equipment and follow the painted southern trail toward camp. Try tapping near a wolf, then on a tree. Use J or the attack button to gather. Walk north after meeting the elder. Tap the trial, select Shaman and use Throw. Compare road travel to combat. Test the same route with the mobile browser toolbar open and closed.

## Implementation and acceptance evidence

1. The two painted views use the same continuous grid as the rest of Greenmire. The action and quest area now sits outside the measured canvas. Taps near the cave passages and clearing trail extend across their boundaries. Keyboard and stick movement use the same world coordinates. The existing camera follows the player elsewhere.
2. A resource tap routes beside the node and faces it. Only explicit attacks can gather. Direct monster taps still target combat and NPC or loot taps retain their interactions.
3. The renderer tests the source alpha at the player's and active followers' positions. A covering tree draws at 40% and recovers over 250 ms. The test sampled 40%, 70%, 100%, follower 40%, unrelated tree 100%.
4. A* considers reachable approaches and building bases. Shortcut checks use actor clearance. Remaining frame distance carries across turns. Runtime multipliers preserve saved speed and form modifiers. Base travel measured 187.5 px/s and roads 243.75 px/s at 20, 30, 60 and 120 simulated updates/s. The unmodified goblin retained 150 px/s while attacking. Nearby threats, active attacks, invulnerability, spinning or pursuing a target suppress travel bonuses.
5. The existing trial UI was hidden in CSS. It now reads the current incomplete step beneath the quest, opens the tree, saves selection and displays the rite prompt. The test changed from Hobgoblin to Shaman, checked 1/25 after Throw and used a completed-trial fixture for the rite.
6. Villagers check reservations and spacing before moving or choosing a target. Followers use periodically refreshed positions away from entrances. In a 30-second fixture with 10 villagers, minimum separation was 30 px on a 32 px grid. The test checked every step against reserved space and terrain.
7. A baseline canvas trace recorded a fading 2×2 world-pixel #d3b875 walking particle. Removed it and changed overlapping rectangular shadow fills to a single stepped silhouette. No debug layer was found. Target rings, projectiles and other combat highlights remain. Without the original reporter's screenshot a larger or different artifact cannot be ruled out.
8. Label positions use cached opaque sprite bounds including current animation offset, padding and scale. The test checked finite anchors for 17 creature and human types at both evolution settings, including bosses. No merchant actor exists yet.

## Repeat the checks

From this folder, run `python -u tests/playtest.py` with Python Playwright and Chromium installed. Git must have c7869e1 available. By default screenshots go into the ignored captures directory. Set CAPTURES to change it or OFFLINE_ONLY=1 to run just the update check.

The suite passed in headless Chromium. The loopback server serves the original release and the unmodified candidate for the update test. It creates campaign and preview saves with the old UI, activates the new worker, verifies both stored strings byte-for-byte and checks an unrelated cache survives. It reloads offline, continues both slots and re-saves a synthetic older campaign with legacy equipment flags, missing counters, follower XP, trial progress, a named villager, altered speed, rescues, resources and a cut tree. Cache version is offline-games-monsterborn-phase1-01.

For the scripted campaign only, the server instruments a test copy in memory with seeded random numbers, state inspection, route sampling and a controlled frame clock. Real Playwright keyboard, mouse and touch events drove new campaigns through the awakening, cave, Pip, rogue, camp, elder, tracking and north woods. No direct state setup was used to advance those campaigns. Separate fixtures then exercised resources, cover, return passages, crowds, labels, speed and the rite. No relevant console errors or page exceptions occurred. Test hooks are absent from the game files.

Desktop was 1280×800 and the touch campaign was 390×844 at device scale 3. Additional checks covered 320×640, 390×700, 844×390 with simulated safe insets, 568×320, 320×568 and 768×1024. Inspected the clearing exit, canopy, camp, trial, narrow exploration and landscape captures. Route probes ended within one tile of all named map anchors, the side cave and four boundary samples.

## Remaining gate

Human review is pending. Check physical iOS Safari and Android, real browser chrome and notches, touch comfort, pursuit difficulty and sustained frame pacing. Automated geometry and simulated time do not measure physical device performance. Map probes checked routes, not a manual walk over every perimeter tile. Full late-game campaign balance, all save histories and the later phases remain outside this checkpoint.

# Campaign expansion · Greenmire

## Phase 0 · Reference and plan

Git checkpoint `checkpoint/monsterborn-12f` points to `2f8493f`, the tested release and GitHub main at the start of this work. The supplied checkout started at d3c7b63 and fast-forwarded cleanly. The numbering below follows the new playtest brief, independently of the older release numbers.

### What is already in the game

- Canvas 2D, a 150 × 120 tile world, 19 inline sheets, Web Audio and one HTML application. One service worker validates the build marker and complete HTML before caching it. HTML is network first with a matching offline fallback. The client already has title activation, an in-play save and retry, and a reload guard. Keep that protocol.
- Save format 2 stores P, G, packed fog and selected companion fields. Campaign, woodland and field test use separate localStorage keys. Positions, cut tiles, names, jobs, history, rites, alliances, quest flags and the gear rank persist. Combat targets, path, raid units and animations are transient. Interrupted mandatory raids restart. Add optional fields with defaults and preserve existing eligibility.
- Leave the cave, meet Pip and Gobb, hunt five wolves or befriend the pack, name the village, build a hut or report both Ranger finds, earn a name, settle the North Pack, defeat four adventurers, build the palisade and forge (30 wood, 22 stone, 4 iron), defend, settle Reed Kin and Mire Clan, face Aldric. The nation ending leads to free roam and the optional Queen. Ash Hollow offers a separate crossing dispute. Trades build trust, alliances and surrender consume or produce supplies, duels can recruit chiefs. Local workers, guard posts, healing, companion duties and the 20-second regional simulation already exist.
- Original first rites require level 6. Hobgoblin needs 15 beasts, 5 meals and a hut. Shaman needs 25 casts and a name. Sneak needs 12% exploration and 8 night kills. Alternate deeds include the pack, Ironhide, Ash, ruins, healer lore and Hushfoot. A first hut or Ranger report opens tracking.
- Level 14 paths from Hobgoblin are Warlord (5 standing defenders or a chief plus a successful Attack order) and Berserker (150 kills, 15 humans). Shaman leads to Hexer (4 names, shrine, 120 casts) and Stormcaller (shrine, 150 casts, 10 humans). Trust, two ruins, skill hits, recruitment and defence can substitute for some steps. Sneak leads to Assassin (40 night kills and 45% explored) and Trapmaster (120 gathered, tower). All six can master their calling at 18 instead of taking King at 22 with both southern chiefs, all buildings and 6 companions. Standing is separate from form. Each lineage already has sprites, a signature skill, passives and optional gifts.
- Fists, Dagger/Leather (+4/+2), Shortsword/Chain (+7/+4), Warblade/Blacksteel (+11/+6). The latter caches unlock at the road and stronghold in quests 6 and 10. The road chest at (115,57) and caravan at (109,58) are 195 pixels apart, beyond their interaction radii. The objective points to the caravan. A chest tap near the lid can miss and there is no navigable chest entry. The workshop only upgrades the village. Boss followers already enter at 55% HP and 80% attack. They retain full sustained output with multipliers. Combat already has committed arcs, charges, flanks, cleric healing and manual evasion.

### Findings and acceptance checks

1. Remove automatic gathering on first tap and the two-tile canopy search. Verify untouched nodes, explicit collection, enemy priority, interruption, cover and large-ally space. Keep the existing A*, improve route feedback and recovery. Keep follower count in the night branch and compact views. The trial button counts satisfied conditions, independently of their order. Reproduce the reported level-16 case across reload and expose the missing deed, including a ready prompt. Check title and save-first upgrades from 12f.
2. Measure boss ally bursts and recovery, enemy counters, a dodge, a readable interruptible Aldric phase and siege pressure. Reach both chests or craft gear, compare effects and reload. Keep a weak-kit run viable.
3. Keep every existing trial. Add achievement-based, campaign-timed alternatives for the six specialists. Verify first and advanced rites before the crusade, legacy eligibility, deliberate deferral and different paths through to free roam.
4. Extend companion duty experience, specialisation and visible loyalty consequences. Test progression and identity across reload.
5. Measure active time to fortify with workers. Show stock and time, make rival terms distinct, test treaties and costs.
6. Only expand human holdings after core regressions pass. Require distinct encounters, persistent control, opposition and benefits without blocking the ending.
7. Keep the ending. Verify optional adventures after it and avoid spoilers before discovery.
8. Reuse the atlases and measure frame costs. Check readable action and evolution captures, including small screens.
9. Separate scripted UI journeys from prepared scenarios. Run both routes, defeat, recovery, save, layout, offline and upgrade checks. Record metrics, screenshots and limits.
10. Check title, concise controls, payload and cache version. Publish the verified commit on the existing path and check Pages separately.

## Test record

**Baseline.** All nine Python Playwright scripts passed on 2f8493f, including the old expectation of automatic harvesting. The seeded Mossgate Shaman kept Dagger/Leather. First raid 9 foes, 7 seconds from first drop to clear, sampled low 170 HP. Crusade 14 foes, low 154, surrender 19 seconds after the approach log. This was a UI-driven run with a seeded clock. In a separate level-16, post-Aldric Hobgoblin fixture with Alpha and no command strike, the button read **1/2** both before and after reloading. The internal first unfinished index was 0, not a count. Could not reproduce 0/2 with this save. At night the time element contained only “Night” because of conditional operator grouping. Small screens also hide the time element by design.

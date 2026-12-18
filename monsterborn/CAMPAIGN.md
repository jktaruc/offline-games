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

**1 · Field controls.** Browser opening and rite on desktop and touch, update from 12f, night reload, mineral search, trunk and boulder, party spacing, route retry, resume, and layout cases passed. The 390px capture initially showed a two-pixel minimap overlap after increasing button size. Moved it down and rechecked all four sizes. Cover now fades to 24% and samples a larger silhouette. Clear-road pace increased from 243.75 to 271.875 px/s, combat pace remains 150. A quiet crossing left the first UI run waiting at 2/4. A quest-only two-person patrol now approaches after four quiet seconds. A second test encountered a wolf during woodcutting and correctly stopped gathering. The driver now fights nearby wolves and retries. Both the trail and the full Mossgate route then passed, including the free-roam reload. Long travel uses a manual Resume walk to avoid re-entering combat automatically. No fast travel in this increment.

**2 · Combat and equipment.** Added steering-aware Dodge (L), shielded knight arcs, hit-and-run scouts, wolf flanking, charge knockback, interruptible mage circles and a second Aldric phase at 55% with a 1.65 s Sunfall cast. Cleave or skill damage interrupts the cast. Knights lead the crusade ahead of Aldric and the back line. Enhanced the chest hit area, map entries, comparisons, forge alternatives, knight loot and victory reward. Reviewed the Sunfall and workshop captures. Playwright covered both gear upgrades, reload, evasion, interruption, raid defeat and return, human pressure, duels and the unchanged weak-kit route. A level 12 Dagger Shaman faced 15 crusaders, reached a sampled 2 HP and won after 31 seconds from arrival. The previous run had 14 enemies and less notoriety. The runs differed in more than one respect, so their outcomes cannot isolate the effect of the rebalance.

Prepared 12-second browser comparison, 40 ms simulation steps, level 9 Hobgoblin with forge against an inert target, no skills or orders. Before reflects the Phase 1 checkpoint, where combat stats were unchanged. Alpha is tested alone at recruitment strength. A seeded roll and the frame timing can affect exact damage.

| Actor or kit | Hits before → after | Damage before → after |
| --- | --- | --- |
| Alpha | 15 → 9 | 262 → 159 |
| Dagger | 34 → 34 | 1336 → 1362 |
| Shortsword | 34 → 34 | 1454 → 1595 |
| Warblade | 34 → 25 | 1584 → 1700 |

The first tuning pass left the Warblade just below the Shortsword for sustained damage. Increased its melee bonus from 35% to 45% and repeated the measurement. Leather retains the fastest dodge. Alpha still hits rapidly, rests after three blows and shortens that rest at devotion. Test with `python3 tests/balance.py`.

**3 · Rites.** Kept all eleven forms, lineage restrictions, mastery, King and original conditions. A victory in Hold the line now satisfies the level gate at 10 instead of 14. Other new options include rescuing Fern and hunting five beasts, winning two pacts with five names, leading an assault, breaking spells and scouting the cage. Advanced rites can be declined at the Elder. The level-16 report still needs a leadership deed unless the new alliance route applies. The original test save was not available.

Chromium selected all six advanced forms in separate level-up fixtures and checked the old level-14 alternative. Reopening during the final speech now resumes that speech without awarding XP again. A control-only leadership run progressed through Shaman and Hexer, three alliances, both raids and the ending. The first combat driver tried to wait for movement to stop when it had targeted Grumhak. Corrected it to approach while the boss advances. Its fresh replay earned Hobgoblin, Alpha, the East Road kit and Warlord, won both southern challenges and the ending, then recruited the Queen. Reviewed the Warlord, trial and siege captures.

**4 · Companions.** A healthy boar now accepts food and a name under the right conditions. Authority alone is insufficient. A nearby trusted boar vouches for the player. Direct taps still attack. Loyalty records the latest regional decision in Bond. Three 25-second shifts teach each duty a perk, from stone gathering to bracing on guard. Case 18 checked refusal at low health, actual Offer and naming, then prepared three shifts and reloaded. The Warband capture showed the same named boar, new specialty and retained trust loss. No new save slot or duplicated progression table.

**Next settlement checks.** Use the existing work accumulators and stock. Show net material gaps and a production estimate. Reward experienced workers, require a local contribution for the southern chiefs or qualify through trade, and limit supply-funded return journeys to secured banners after the first defence.

**5 · Work, treaties and escorts.** Shared production calculations show current rates and missing materials on the totem tabs. For three named cutters and two named miners starting empty with four iron, the old bottleneck was 22 ÷ (4/25) = 137.5 seconds of stone. Case 19 measured 88.04 seconds with the new rates and 45-second practice bonus. Estimates assume current rates, so practice can shorten the wait. The jetty and cooking pot repairs can be waived through trade. Intimidation checks nearby trusted followers. After the defence, outpost stores pay for travel between camp and discovered allies. Tested the blocked and allowed cases, both directions, follower arrival, cost persistence and a trust-based waiver. Reviewed terms and reran both campaigns successfully.

**Next.** Keep further expansion isolated from main quests. Build a small, optional Eastford road adventure using the existing site, encounter and world clock systems. Verify negotiated and contested control, one-time rewards and save/load, with no new required campaign stage. Full human settlement simulation and separate kingdoms stay on the roadmap.

**6–7 · Optional Eastford adventure.** The ending and Queen remain available in the original order. Barley End, Bell Market, the council and Greywatch open only once the nation is recognised. Choose relief and diplomacy or challenge a guild captain and a company of three to six. An occupation gives one shipment. Trusted holdings restock every three regional turns, up to three shipments. Walking away resets a challenge without a reward. The Queen grants XP and web-breaking dodges. Trust in all four towns plus her allegiance offers a level-18 alternative to the level-22 King gate. The other King tests still apply.

Journey verified approaches to 20 sites. Scenario 20 negotiated three pacts, fought a Gold company, repaired trust and checked the first shipment, restored ownership, King gate and web escape. A distant archer was behind Menu in the first replay. The driver now closes the distance before tapping. Also verified the Copper tier at low standing and withdrawal without ownership. Reviewed screenshots of the mill and the guild encounter. A persistent guild roster, rival kingdoms and a continuous territorial war remain open.

**Release plan.** The game already has weather, day and night, regional ambient effects and authored sprite cycles. Reduce distracting movement and weather during combat. Compress the largest backgrounds only when every RGBA pixel matches, then retest the published file set, service-worker upgrade paths and both journeys.

**8 · Presentation and controls.** The original 19 sheets remain embedded. Switched the cave, glade, terrain and village backgrounds to lossless WebP. Decoding all 19 with Sharp and comparing dimensions and every RGBA byte against 2f8493f gave exact matches. CSS now receives only the four sheets it uses. Reduced the rain and drifting particles during fights. Reduced motion disables camera shake and the animated atmosphere overlay. Combat warnings remain visible.

**Interactive review.** Used Playwright to drive a separate stock Chromium page step by step from screenshots with the live game clock, no game hooks, and reduced motion enabled. Entered Willow in landscape, played through the southeast passage, rotated to 320 × 640, spoke to Pip, saved, switched the context offline, reloaded and continued at the fallen rogue objective. The first review caught an ellipsised cave hint and two truncated labels. Shortened the instruction, separated name and form on narrow phones, repeated the scene transition and checked text widths and screenshots. In the evolution UI the badge and panel now follow a ready alternative together. Completing the selected trial gives it precedence again. The old journey assertion expected the incomplete Hobgoblin page even with Shaman ready. The replacement checks Shaman 3/3, preservation of Hobgoblin tracking and a return to 4/4 after the meals. Also updated the adventure assertion to require the new North Pack and Fern wording.

## 9 · Release verification

### Two control-only playthroughs

Separate fresh games in Chromium used clicks and keys, read-only position and counter probes, seeded randomness and a stepped clock. No inventory, stat or quest grants. Both played the opening, named Fern, studied the Echo stone, built Mossgate, passed the first rite, assigned workers, settled the north and both southern factions, defended twice and reloaded the ending. The Warlord fought the chiefs and went on to recruit the Queen. The Hexer made three pacts. Fern is a wolf. Bay, Ash and Thorn are goblins. The remaining allies are recruited bosses. Both visited the East Road and raided the caravan. The diplomatic route still fights humans.

| At the nation ending | Combat | Leadership |
| --- | --- | --- |
| Active simulation seconds | 236.67 | 218.99 |
| Level and path | 16 · Goblin → Hobgoblin → Warlord | 16 · Goblin → Shaman → Hexer |
| Authority and notoriety | 9 / 100 | 9 / 100 |
| Companions and levels (★ evolved) | Fern 5, Alpha 5, Bay 5, Ash 5, Thorn 5, Ssarak 4, Grumhak 4 | Fern 6★, Bay 5, Ash 5, Thorn 5 |
| Gear | Fists → Dagger/Leather → Shortsword/Chain | Fists → Dagger/Leather |
| Deaths | 0 | 0 |
| Seconds targeting resources | 4.64 | 4.64 |
| Boss engagement seconds | Alpha 5.76, Ssarak 4.91, Grumhak 8.75, Aldric 16.24 | Aldric 15.92 |
| Damage taken / meat eaten / skill MP | 219 / 7 / 275 | 156 / 1 / 197 |
| Lowest sampled HP, defence / crusade | 210 / 264 | 170 / 188 |
| Ending HP / maximum | 340 / 340 | 270 / 270 |
| Remaining wood / stone / iron / meat | 13 / 26 / 15 / 5 | 10 / 19 / 19 / 5 |
| Quest failures / browser errors | 0 / 0 | 0 / 0 |

After the Queen, combat reached level 16 in 252.80 active seconds. The Queen was engaged for 3.55 seconds. Cumulative damage, meals, MP spent and deaths were 222, 7, 295 and 0. Party at that point was Fern 6★, Alpha 6★, Bay 6★, Ash 6★, Thorn 5, Ssarak 4, Grumhak 4, Spider Queen 1. The next destination became Barley End.

The clock excludes menus, dialogue and automation delays. It includes active worker production. Gathering measures direct resource targeting, excluding travel and passive worker time. Damage is cumulative player HP lost before healing. Boss timers count pursuit, challenge, injury or raid presence. These figures compare repeatable routes. They are poor predictors of a first-time player's session length. The first defence remains short for an organised group. From the first enemy falling to a cleared wave took four seconds for combat and five for leadership, compared with seven in the reference run. Gather human feedback before tuning that fight again.

### Regression scope

All eleven invocations passed after fixes and reruns. Playtest ran in its separate OFFLINE_ONLY and ROUTE_ONLY modes. Run the ten scripts in monsterborn/tests with Python, Playwright, Chromium and the repository history, plus a second invocation of `python3 tests/nation.py --combat`. Use separate CAPTURES directories. Playtest and updates need the historical Git objects. Scenario checks include state setup for isolated later encounters. They cover alternate rites and mastery, fallen companions, defeat and a failed defence, recovery, chest and forge, the postgame company, clearances, 10,000 regional turns, and 30/120 Hz consistency. The HUD overlap test covers 320 × 640, 390 × 844, 844 × 390, 768 × 1024 and 1280 × 800. Safe-area padding was simulated in landscape. These are browser viewports, with no physical notch or OS touch accuracy test.

In a later scene exit test, the extra form line on narrow phones let the quest card capture the north passage tap in Pip's clearing. A smaller quest card still attracted nearby touches. The final CSS hides the redundant kit strip in the clearing at 375 px and below, and leaves a central gap beside the trial. Retested the passage before and after unlocking trials, the opening and the actual offline files. Full campaign replays were on the same game logic before this narrow-screen CSS change.

The two 80-frame samples of a 40-actor scene measured median / p95 / worst step and render work in ms. Results were 2.4 / 8.2 / 30.5 and 1.8 / 6.4 / 17.8 with concurrent tests. The reference was 2.1 / 6.0 / 13.4 and 1.4 / 2.5 / 2.9. Shared CPU load varies. Do not interpret this as a frame-rate improvement.

Eight past worker releases preserved campaign and preview saves during updates and left an unrelated cache alone. Legacy fixtures retained forms, stats, equipment, jobs and trial progress. A Phase 11 → 12f → alpha test covered reconnect, an intentionally failed save, retry, one reload, offline continue and automatic title update. The original level-16 player save was unavailable. Save schema 2, identifiers, URL scope and local storage keys are unchanged.

## 10 · Build and compatibility

The title, manifest and ending retain Monsterborn: Fang to Crown. Added a description and keyboard instructions. Both the HTML and worker identify phase13-01. The single HTML fell from 6,301,629 to 5,142,781 bytes (18.4% smaller). The six-file demo ZIP is 3,795,955 bytes with index.html at the archive root. Use HTTPS or localhost for offline support. Existing progress remains on the same origin and browser profile. A separate itch.io origin would have its own storage.

A separate, unmodified loopback run compared the HTML, manifest, icons and worker byte for byte, checked title, worker activation and phase13-01 cache, started Laurel, saved and continued while offline. No console warnings or errors were observed in that run. This verifies the local build independently of GitHub publication. Physical device installation, iOS Safari, Android WebView and long-running background eviction are untested.

Before the last grove-only CSS adjustment, in five fresh Chromium contexts per build on loopback, median navigation to a visible New game button fell from 870 ms to 611 ms. Observed ranges were 603–959 and 408–897 ms. Builds were interleaved while other tests ran. This measures the title, excluding offline installation time and Internet latency.

### Outstanding work

- Keep the original eleven forms. Dedicated new sovereign forms, more personal follower stories and deeper consequences for desertion remain design work.
- The East Road is a small postgame adventure. Separate kingdoms, persistent guild expeditions, rebellions and large-scale settlement economies remain deferred.
- Instrument more first-time mobile play, especially the first raid, weak gear, long names, crowded corners and endgame time to King. Both journeys finished as advanced forms. The King's alternative was verified in a prepared scenario.
- Continue cross-browser, real-device, installation and long-session testing. GitHub publication and public HTTP verification are tracked separately from local QA.

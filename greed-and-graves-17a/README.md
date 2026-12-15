# Greed & Graves · Phase 17A

[Play the 15-wave campaign](https://jktaruc.github.io/offline-games/greed-and-graves-17a/) · [Phase 16](https://jktaruc.github.io/offline-games/greed-and-graves-16/) · [Raw simulation results](results.csv)

Choose **Play → Campaign**. Hold the core by defeating the party or breaking its morale. After a victory, choose **Prepare Next Wave** to scout and edit. At a milestone, choose **Chapter Complete** first. The game saves on this browser. Open the game online once and allow the service worker to finish caching before going offline.

## Progression and difficulty

K, R, P and M stand for Knight, Rogue, Priest and Mage. The first letter is the leader. Non-rival expeditions can swap the last two positions based on the campaign seed. The table shows base levels before seeded variation of 0–2 levels, returning adventurer merits and Vale’s command bonus. Rank controls equipment tier and access to skills. The last column counts successful defences out of 320 isolated tests per wave. It measures how the scripted layouts performed.

| Wave | Chapter | Expedition | Party | Base level / rank | Credits | Cap | Tactical change | Held |
|---:|:---:|---|---|---|---:|---:|---|---:|
| 1 | I | Copper Scouts | KR | 3 F | 115 | 7 | Basic attacks, reckless lead | 280 |
| 2 | I | Lantern Bearers | KP | 6 E | 125 | 8 | Shield block and a heal | 298 |
| 3 | I | The Grey Oath | KRP | 8 E | 135 | 9 | Vale leads a narrow melee front | 260 |
| 4 | II | Cinder Guild | KRM | 11 D | 142 | 10 | Disarm and armour-piercing magic | 268 |
| 5 | II | Reliquary Thieves | RPM | 14 D | 150 | 11 | Greedy leader, ranged support | 275 |
| 6 | II | The Grey Oath | KRP | 17 D | 160 | 12 | Two disarm kits | 254 |
| 7 | III | Ash Pilgrims | KPM | 21 C | 175 | 13 | Ash cloaks halve fire | 225 |
| 8 | III | Viper Company | KRM | 26 C | 182 | 14 | Two kits and half poison | 244 |
| 9 | III | The Grey Oath | KRPM | 28 C | 210 | 15 | Fourth member, tower shield, two heals | 174 |
| 10 | IV | The White Choir | PKRM | 31 B | 225 | 16 | Priest leads with two heals | 212 |
| 11 | IV | Ember Lancers | MKRP | 35 B | 250 | 17 | Reckless Mage with ash cloaks | 141 |
| 12 | IV | The Grey Oath | KRPM | 42 A | 260 | 18 | Tower shield, kits, antidotes, unbinding | 130 |
| 13 | V | The Gilded Hunt | RKPM | 51 S | 290 | 19 | Relic gear, two kits and antidotes | 146 |
| 14 | V | Choir of Embers | KPMR | 54 S | 325 | 20 | Knight screens two heals and ash cloaks | 97 |
| 15 | V | Vale’s Last Oath | KRPM | 57 S | 350 | 21 | Rally, poison cleanse and specialist support | 93 |

Each chapter ends with the Grey Oath. Vale gains two levels over the listed base at the first four milestones. Survivors who retreat can return with merits. In the finale **Marshal Vale** starts at level 65 before merits, blocks every second direct guard hit and raises the Oathbanner once at half health if alive. It purges poison and heals each survivor by up to 12. **Nix** carries two kits, **Iona** can heal twice and **Sol** shortens the first web beside multiple guards to 0.25 seconds. Fire can still ignite the web.

## Credits, training and renown

| Chapter | Waves | Base credits | Capacity | Cumulative renown on a fresh run |
|---|---|---|---|---|
| I · Dungeon Initiate | 1–3 | 115–135 | 7–9 | 6–9 |
| II · Dungeon Keeper | 4–6 | 142–160 | 10–12 | 12–18 |
| III · Dungeon Warden | 7–9 | 175–210 | 13–15 | 18–27 |
| IV · Dungeon Lord | 10–12 | 225–260 | 16–18 | 24–36 |
| V · Dungeon Overlord | 13–15 | 290–350 | 19–21 | 30–45 |

- Credits are a per-wave build limit. The starter spends 85 of 115. Finishing an optional objective grants 5 for the next wave only. Unspent credits do not accumulate. A loss preserves the same opponents, build limit and training. Reward contracts can add up to 35% of the current limit, rounded down, subject to the existing funding rules.
- A clear earns 2 renown and its objective adds 1. Only the highest result per wave counts across runs. Spider and Web unlock at 2, Orc at 6 and Minotaur at 12. A fresh run can unlock all five species by wave 7 without any optional wins.
- Guards that deal direct damage in a win train as a species for that run. The first five qualifying wins grant two levels each, then one per win to level 20. The second win promotes the species one rank. The training price increase receives a 25% discount at 18 renown and 50% at 24. Discounts round down to whole credits. Master titles advance at 2, 6, 12, 18, 30 and 45.
- One Goblin or Skeleton takes 1 capacity, a Spider or Orc takes 2 and a Minotaur 3. Fourth and subsequent copies cost an extra 5, 10, 15 and so on. Existing ambush and formation fees apply. Each new chapter opens 20 more floors.
- Layouts persist. Training and changing contracts may put a retained layout over budget. Remove or move pieces before the next invasion. Removing a piece releases its cost and recalculates contract income. No purchase is permanent.

## Saves and release boundary

17A uses its own storage prefix and cache. On first load it copies same-origin Phase 16 data when present, with a Phase 15 fallback. Existing saves stay on their original page. An active run resumes at its wave under the new rules. A completed six-wave run opens wave 7. Historical clears keep their scores even where objectives changed. Previously earned monster licences carry over. Rival merits reset on import because the party changed. Save transfer requires the same browser profile and origin. A different device, private browsing session or downloaded file has separate storage.

## Automated evidence

The checkout at `902a5818fb2f0660a3e2d9f6a5cc76e4e8b559d6` contains the single-file Phase 16 game and service worker. No separate runner was checked in. [simulate.cjs](simulate.cjs) wraps the embedded deterministic simulation, using the game's actual seeded party generation, fog exploration, placement validator, 50 ms clock, scoring and settlement. It also runs the original Phase 16 code directly to produce migration inputs.

| Check | Result |
|---|---|
| 15 waves × 16 build plans × 20 seeds | 4,800 valid outcomes, 3,097 defences. At least two distinct winning placements per wave per seed. |
| Continuous runs, seed 42 | Pockets 39, Phalanx 39, Bastion 38, Huntsmen 39 renown. All four cleared 15 waves. |
| Adaptive objective run, seed 42 | 15/15 objectives and 45/45 renown. Included an equipment contract and a reserve budget. |
| Checkpoint round trips | All five runs saved and reloaded after each win, including the final screen. Tiles, orders and entities persisted. |
| Retries and duplicate rewards | Two forced breaches replayed identical rosters and event logs. No additional supply, training or renown. Repeated settlement and repeat campaign checks passed. |
| Phase 16 import | All six post-clear states passed. The completed save continued through wave 7 to wave 8. Source keys stayed unchanged. |
| Chromium | Offline service-worker reload, starter, wave 1 report, chapter I transition, wave 15 victory and results after reload passed. Classic, Daily, Roguelite, Endless and Sandbox opened. |
| Display checks | No horizontal overflow in sampled panels at 320×640, 390×844, 844×390 and 1366×768. Browser checks use seeded checkpoints for waves 3 and 15. |

Run `node simulate.cjs` from this directory with Node 24 and the sibling Phase 16 directory. It checks the committed CSV. Use `--record` only to regenerate it after deliberate balancing changes. Run `node browser.cjs` with Playwright and Chromium installed. Set `CHROMIUM` to a system executable if needed. The test serves the game on a temporary loopback port.

### Difficulty spikes and limits

The largest drops came at waves **9** (76% to 54%), **11** (66% to 44%) and **14** (46% to 30%). The finale held in 29% of cases. The four-member formation punishes isolated guards. Fire wards sharply reduce the value of repeated runes. The all-trap Crucible plan held 20/20 on wave 13 and 0/20 on wave 14.

**Grouped guards remain dominant.** Pockets held 298/300, Bastion 293/300 and Phalanx 283/300. The single guard line held 52/300. Early Goblins and Skeletons remain useful alongside webs and heavier guards. Unbinding forced a change of plan to earn the final objective on the perfect run.

The matrix uses a common L-shaped corridor with different side posts, traps and unit orders in the placement sequence. It allows the minimum prior renown, no training and no bonus supply. Unavailable or unaffordable placements are skipped. Plans can converge on identical early layouts. The minimum counts deduplicate actual placements. The continuous runs include real training and bonuses and rebuild between waves. These results do not estimate human win rates. Branching mazes, extreme treasure economies, physical phones, Safari and long-term retention still need playtesting.

## Monster roadmap

| Species | Rank | Ability | Availability |
|---|:---:|---|---|
| Goblin | F | Pack tactics | Playable |
| Skeleton | E | Bone armour | Playable |
| Giant Spider | D | Poison | Playable |
| Goblin Archer | D | Ranged ambush | Planned |
| Orc Warrior | C | Rage | Playable |
| Wraith | C | Physical resistance | Planned |
| Minotaur | B | Crushing blow | Playable |
| Troll | B | Regeneration | Planned |
| Necromancer | B | Limited summoning | Planned |
| Gargoyle | A | Dormant ambush | Planned |
| Lich | A | Area magic and curses | Planned |
| Dungeon Dragon | S | Fire breath | Planned |

The seven planned entries are disabled metadata only. No new art or combat implementations are included. The single-file configuration lives under `roster`, `objectives` and `chapters` in [index.html](index.html).

**For 17B**, benchmark Archer sightlines and Wraith durability on open rooms, bends and split routes before broadening the roster. Compare against Pockets and Bastion with matched budgets. Track how often the new units crowd out Goblins or Skeletons, and repeat the wave 9, 11 and 14 tests with ordinary player layouts before changing credits again.

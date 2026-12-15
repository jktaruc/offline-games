# Greed & Graves · Phase 18

[Play Phase 18](https://jktaruc.github.io/offline-games/greed-and-graves-18/) · [Combat Showcase](https://jktaruc.github.io/offline-games/greed-and-graves-18/?dev=showcase) · [Interactive balance report](https://jktaruc.github.io/offline-games/greed-and-graves-18/balance.html) · [Tables and data](MEASUREMENTS.md) · [Phase 17C](https://jktaruc.github.io/offline-games/greed-and-graves-17c/)

**Try leaving the centre of a junction empty.** Put a guard on either side, one a tile ahead and an Archer behind them. The party can now enter the junction and come within reach of three guards at once. In the same 600 cases, the monster-focused plan held 257 times with a guard occupying the centre and 439 times with the open formation. The placement difference was bigger than any price adjustment.

![A party takes a Dragon breath attack in Elite Encounters](evidence/dragon.png)

## Before and after

Each release faced 7,800 deterministic invasions using its own shipped code. The campaign has the same 13 monsters, four traps, two terrain and strategy pieces, seven rewards, four adventurer classes, five chapters and 15 waves. All 23 embedded images matched the previous release by SHA-256.

| Measure across all trials | 17C | 18 |
|---|---:|---:|
| Core held | 5,857 / 7,800 | 5,978 / 7,800 |
| Win rate | 75.1% | 76.6% |
| Mean core HP including breaches | 67.58 | 68.98 |
| Damage per credit spent | 1.15 | 1.15 |
| Guards engaged | 84.6% | 82.6% |
| Traps triggered | 62.3% | 60.8% |
| Mean damage from traps | 48.86 | 48.34 |
| Mean adventurers killed | 2.32 | 2.32 |
| Mean unspent credits | 8.74 | 10.09 |
| Mean simulated seconds | 22.06 | 22.06 |

[Every wave, strategy, layout, chapter and unit](MEASUREMENTS.md) · [Grouped CSV](evidence/summary.csv) · [17C raw results](evidence/before.csv) · [18 raw results](evidence/after.csv)

### What worked

- **Ranged and frontline** held 94.5% of its battles, including 110 of 120 in Chapter V. Mixed defence held 93.8% overall and the control plan 93.7%. A Goblin, Skeleton and Spider remain useful late with control or ranged support. A centre-occupied low-rank swarm still held only 22.5%. The open version held 57.8% overall. Both pure swarm plans fell in every Chapter V trial.
- **Monster placement** improved from 32.7% to 42.8% for the occupied centre and from 65.3% to 73.2% for the open centre. The crossfire plan combines an open post and Archers without traps. It held 84 of 120 late battles. The fixed scripts leave credits unspent once they reach their last post or capacity.
- **Treasure and Mimics** held 88.2%. The plan includes real gold and attempts Mimic placements from their unlock. Neither pays contract credits. In a separate paired test across 100 seeds, high-greed parties opened 100 false chests and cautious parties opened 47. Veteran Rogues in the high-greed party exposed 42 before the bite. The test controls greed and training, so these counts apply to that encounter.
- **Traps alone** held 73.5% overall, including 40/40 on each of Waves 10 and 12, but 0/40 against the Ash Pilgrims on Wave 7. Fire immunity would remove too many tactical choices. Ash cloaks now take two-thirds damage, rounded up. Keep a second damage source.
- **Layout** mattered. Regular corridors held 84.3%, long ones 82.1%, rooms 76.6% and forks 63.5%. Long corridors averaged 24.13 seconds versus 18.64 on regular corridors. The existing floor limits stayed in place. Patrol the intersection before a fork or defend the point where paths rejoin. One exposed branch can bypass most of a fixed plan.
- **Utilisation fell** by two points for guards and 1.5 points for traps. Rear posts can sit idle when an early post wins, or when a party takes a different route. Battle analysis now shows deployed and engaged guards, trap activations, unspent credits and suggestions based on that fight.

### Expedition difficulty

| Wave | Win rate 17C → 18 | Resource or party adjustment |
|---|---|---|
| 7 · Ash Pilgrims | 56.7% → 62.3% | 175 → 182 credits, 13 → 14 capacity. Veterans start learning repeated traps. |
| 10 · The White Choir | 57.7% → 64.4% | 235 → 250 credits, 18 → 19 capacity. The lead Priest retains two heals. |
| 12 · The Grey Oath | 63.5% → 66.0% | Keep the first snare away from the largest group to draw out the unbinding ring. |
| 14 · Choir of Embers | 45.2% → 47.3% | One Priest heal instead of two. Ash cloaks still protect the party. |
| 15 · Vale’s Last Oath | 56.7% → 54.6% | The single Oathbanner rally heals 15 per survivor, up from 12. It still cleanses poison and curses. |

The chapter win rates were 92.9%, 92.5%, 71.7%, 69.9% and 56.2%. Wave 7 remains a large step up. Wave 14 was hardest on the mixed-map test, while the older 42-plan corridor test put Wave 15 last at 29% versus 54% on Wave 14. The difference comes from the selection of builds and maps. The older test includes single-species lines and empty pre-unlock layouts. Both matrices require several genuine ways to win. No outcome overrides, automatic retries or combat stat substitutions are used.

### Economy and roster

Prices below are untrained campaign costs for the first copy. Capacity and renown gates stayed the same. The campaign keeps two renown per first clear plus one for the objective, best result per wave, five non-cumulative objective credits for the next wave and training discounts of 25% at 18 renown and 50% at 24. The fourth repeat costs five extra credits and each subsequent copy adds another five to its fee. Reward contracts share the remaining threat funding and a 35% campaign budget cap. Re-placing a reward does not create new funds. Equipment can strengthen the whole expedition and healing needs eligible encounters both before and after it. The main comparison used no equipment or healing income. Dedicated tests exercise these rewards and the funding ceiling.

| Defender | Credits 17C → 18 | Capacity | Role, adjustments and counterplay |
|---|---:|---:|---|
| Goblin | 9 | 1 | Pack bonus +3. Brace reduces later pack hits by 1 instead of 2. The bonus can return after 2.4 seconds away from packs. Fragile alone. |
| Skeleton | 12 | 1 | Blocks three physical damage. Mage fire bypasses armour. |
| Giant Spider | 21 | 2 | Refreshes venom. Effective against shields. Antidotes reduce the ticks. Corrected duplicated stat text to match the existing 32 base HP. |
| Goblin Archer | 22 | 1 | Shoots through allies. Two arrows per rolling second across the dungeon. Corners, a Knight, or close combat reduce its value. |
| Orc Warrior | 33 → 30 | 2 | Gains eight damage at half health. Focused fire can end the fight before the next swing. |
| Wraith | 32 | 2 | Saves 40% against physical hits, rounded down. Holy counters from trained Priests remain strong. |
| Mimic | 30 | 2 | One +16 surprise bite. An experienced Rogue can reveal it. Greedy leaders now value visible gold detours more highly. |
| Minotaur | 66 → 54 | 3 | +12 every third strike. A snare can buy that swing. Pursue or Reinforce premium 35 → 20. |
| Troll | 48 → 43 | 3 | 124 → 136 HP, 1.50 → 1.45 s between attacks. Still heals at most 35 per invasion and stops healing for three seconds after trained Firebolt. |
| Necromancer | 48 | 3 | Two active Skeletons per caster and four total per invasion. Leave summon space. A visible flank exposes the caster. |
| Gargoyle | 75 | 4 | One stun, shared three-second immunity. Magic punishes stone form. |
| Lich | 85 → 76 | 4 | Four-tile line of sight and a radius-two curse. A shared ward prevents stacking. Vulnerable in melee and to holy magic. |
| Dungeon Dragon | 125 | 6 | One 2×2 guardian, open bypass required. 34 breath damage after a 1.45 s warning. Coordinated attacks and a clear escape lane are effective. |

| Trap | Campaign cost | First two triggers | Third and later triggers against veteran expeditions |
|---|---:|---|---|
| Spike Trap | 5 | 9 damage | 8 damage |
| Poison Darts | 8 | 6 ticks of 4 | 5 ticks of 4 |
| Web Trap | 11 | 1 s snare | 0.75 s snare |
| Fire Rune | 17 | 9 area damage | 8 area damage |

The web ignition bonus fell from seven to six. Familiarity counts actual triggers of each kind in a veteran campaign party. A disarmed device teaches nothing. Existing wards, poison caps and snare recovery also apply. The Oak Door and Mire keep their four and six credit prices. The editor explains cost and capacity shortfalls and protects the last connected route. Carve a bypass before closing the original passage.

### Dragon positioning audit

The compact side chamber in the 7,800-battle comparison put only the first adventurer in the cone and left a clear step ahead. The attack dealt zero fire damage there in both versions. A [separate 400-fight comparison](evidence/dragon.csv) examined two waves, five formations and 20 seeds per release. It exposed a bug where allies could share an escape tile or dodge onto someone else's tile. Phase 18 reserves occupied and already claimed landing cells.

A wider chamber in the supported lair plan brought more of the marching line into the cone. On Wave 15 it dealt 1,020 breath damage across 20 fights, with a Knight covering one ally per cast. Lair held 40/40 across Waves 14–15, while a lone Dragon held 0/40. The crown and tomb combinations won only 5/20 and 2/20 finals. The lair also won all 20 finals with the tight chamber. The data gives no reason to credit those wins entirely to breath.

### Intelligence, camera and controls

Cautious parties consider known hazards on the approach, and greedy leaders pursue visible gold more readily. Trained Knights consider their own health and the danger to their ally before intercepting arrows. Priests consider impending poison and pressure on the leader. Experienced casters prefer finishing vulnerable targets they can see. Threat scoring now includes the unbinding ring and revised cloak and banner values.

The camera tracks visible ranged attacks, breath wind-up, larger silhouettes and living party positions. Zoom eases back after the action. Allies favour free floor around the front, with extra clearance beside large defenders. Arrows have contrast edges and fletching. Spectral shots have a bright centre and an impact ring. Dragon flames and bright hit effects use less screen space.

| 17C warning | 18 warning |
|---|---|
| ![Only the marching line in view](evidence/warning-17c.png) | ![Caster and targets visible together](evidence/warning.png) |

[Mobile breath](evidence/dragon-mobile.png) · [Summoning](evidence/summon.png) · [Curse](evidence/curse.png) · [Mimic](evidence/mimic.png) · [Showcase](evidence/showcase.png) · [Battle analysis](evidence/analysis.png) · [Campaign victory](evidence/victory.png)

## Combat Showcase and modes

The [developer link](https://jktaruc.github.io/offline-games/greed-and-graves-18/?dev=showcase) starts a looping sequence of 17 small encounters. Select a fight to isolate it. Use **Loop on** or **Loop off**, **Next**, **Restart**, speed and pause controls. Exit returns to the main game. Each scene uses a legal layout, a seeded party, live combat and the normal renderer. The loop moves on once a scene has demonstrated its contents. The developer session uses temporary memory and cannot settle a campaign victory or save a score.

Classic remains the free builder and preset benchmark. **All Encounters**, **Elite Encounters** and **Gilded Bait** retain their exact layouts. Parties can still fall early in All Encounters. Animation Lab remains available for individual actions. Daily uses a date seed, Roguelite uses five expeditions with a choice of boon after each earlier success, Endless adds five credits per win, and Sandbox removes most price pressure for experiments.

## Verification and limitations

- [Comparison](evidence/comparison.txt) and [baseline](evidence/baseline.txt) used 13 plans × four maps × ten seeds × 15 waves each. The [original fixed-step suite](evidence/simulation.txt) added 12,600 isolated invasions on 42 plans and 20 seeds. Recorded matrices reproduced exactly. The [corridor CSV](results.csv) reports wins out of 20 per plan and the minimum number of distinct winning entity layouts across seeds. That minimum was eight on Wave 15.
- Nineteen seed-42 campaign runs cleared 15 waves with a reload after every win. One earned all 45 renown. The tests compared scouted and actual parties, saved layouts, retries, duplicate settlement and six legacy Phase 16 checkpoints. [Migration and earlier tactics](evidence/tactics.txt) covered all 15 Phase 17C checkpoints with their original keys intact.
- [Mechanics](evidence/regression.txt) checked real attacks and special activity from all 13 species, every trap, door, mire and reward, the old presets, all five other modes, repeated refunds and legal escape tiles. [Elite checks](evidence/elite.txt) isolated summoning limits, stuns, curses, fire, line of sight and counters.
- [Offline UI](evidence/browser.txt) exercised a local service worker, campaign play from saved Waves 1, 3 and 15, chapter completion, victory reload, all other mode briefings and offline entry into the showcase with the original campaign intact. [Showcase](evidence/showcase.txt) cycled through all encounters and checked isolation and exit. [Report checks](evidence/report.txt) covered 1366, 390 and 320 px.
- [Live combat traces](evidence/visual.txt) measured 29.0 battle draws per second on 1366×768 desktop and 30.0 on 390×844 touch emulation in a 20.45 s encounter. Browser animation callbacks averaged 56.9 and 59.2 per second. These samples predate the final dodge correction. The game targets 30 canvas draws per second. Physical phones, Safari and extended thermal performance remain untested.
- No invalid or nonterminating battle occurred in the recorded campaign grids. Neither the finite tests nor the scripted win rates establish universal balance. Very crowded corners can still overlap, and narrow maps can leave empty space on tall phones. Dragon pursuit still checks local legal steps and may stop at a turn. Wave 7, the Wave 14 fire matchup, repeated ranged posts and branch coverage deserve human playtesting.

Open the game once online in the same browser and origin as Phase 17C for migration and offline caching. Phase 18 has separate keys and a separate service worker. Extract the ZIP for a standalone copy. Local-file storage and access depend on browser policy. The game and the report embed their runtime data.

### Reproduce the checks

Use Node 24, Playwright 1.62.1 and Chromium 156 in a checkout containing the Phase 16 and 17C sibling directories. Set CHROMIUM to the system browser path and CAPTURES to an existing screenshot directory if needed. The browser checks use local pages or intercepted responses. The matrix commands verify the recorded results by default. The optional --record flag updates their CSV files.

```sh
node balance.cjs --before
node balance.cjs
node simulate.cjs
node dragon.cjs
node regression.cjs
node tactics.cjs
node elite.cjs
node browser.cjs
node visual.cjs
node visual.cjs --extra
node showcase.cjs
node summarize.cjs
node report-test.cjs
```

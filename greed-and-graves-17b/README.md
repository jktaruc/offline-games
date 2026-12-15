# Greed & Graves · Phase 17B

[Play Phase 17B](https://jktaruc.github.io/offline-games/greed-and-graves-17b/) · [Play Phase 17A](https://jktaruc.github.io/offline-games/greed-and-graves-17a/) · [Test log](evidence/simulation.txt) · [Final results](results.csv) · [Preliminary results](preliminary.csv)

**Try the new guards immediately.** Choose Classic, open **Presets → Hollow Guard**, load the preset and start an invasion. A Goblin holds the lane for an Archer. Further down the corridor the party encounters a Wraith and a Troll. This demonstration lets the invaders reach the core. Use **Modes → Animation Lab** to scrub each action or flip the facing direction. After an invasion, open the battle report and expand **Class abilities** to see interceptions, resistance and healing.

![The Knight intercepts a shot from behind the Goblin in Hollow Guard](evidence/archer.png)

[Wraith in combat](evidence/wraith.png) · [Troll in combat](evidence/troll.png) · [Archer sight overlay](evidence/sight.png) · [Pack volley](evidence/volley.png) · [Spectral attack](evidence/spectral.png) · [Regeneration](evidence/regeneration.png)

## Eight playable species

The five existing species keep their rules. The three additions share the existing Arsenal, placement checks, guard orders, save format, campaign training and repeat fees. Each new portrait uses the neutral pose from its own painted sprite sheet. All three sheets are embedded in the game. The four future species remain disabled.

| Guard | Rank | Credits proposed → final | Capacity | Unlock | Wave at 2 renown per clear | Level 1 HP | Hit / interval |
|---|:---:|---:|---:|---:|---:|---:|---:|
| Goblin Archer | D | 22 → 22 | 1 | 4 | 3 | 21 | 6 / 1.05 s |
| Wraith | C | 35 → 32 | 2 | 8 | 5 | 53 | 12 / 0.90 s |
| Troll | B | 50 → 48 | 3 | 14 | 8 | 124 | 17 / 1.50 s |

- **Goblin Archer** shoots through allies up to four tiles away. A wall, a blocked diagonal corner or a closed door breaks sight. Gold tiles in the editor use the same ray test, with doors closed. The protected entrance is safe. The first shot reveals an ambush. A Goblin engaging the party gives a single +2 ranged bonus. Melee halves the base damage. All Archers together can fire at most twice in a rolling second. Trained Knights can intercept for an exposed companion every 1.6 seconds, depending on loyalty, training and the victim's health.
- **Wraith** saves 40% of each Knight or Rogue hit, rounded down. Its magic bypasses Shield Block. Trained Priests deal 8 extra holy damage. Wraiths obey the same floors, walls and entrance rules as every other guard.
- **Troll** takes every other regular movement order and keeps the existing emergency retreat. In melee it recovers up to 5 HP per second, with a lifetime limit of 35 per Troll per invasion. A trained Mage's Firebolt resets the healing timer and suppresses it for three seconds. The green aura turns orange during suppression.
- **Adventurers** use current sight and revealed ambushes. A trained Priest or Mage can change targets during a clash. Discipline or specialist training permits ranged counters out to three tiles, rising to four for veterans. A Mage can turn on an Archer that has already fired. Healing still takes priority when a Priest can save a wounded ally. Scouting advice reflects the actual party and available guards.

## Campaign and economy

A victory earns two renown. The optional objective adds one renown and five credits for the next wave only. The ledger keeps each wave's best score, so optional objectives and previous runs can unlock guards early. Losses pay nothing. Guards dealing direct damage in a win train by species for that run. The fourth copy costs five extra credits, the fifth ten and so on. Training discounts still start at 18 and 24 renown.

The campaign adds one capacity from wave 8 onward. Waves 9, 11 and 13–15 gain five base credits each. Wave 12 gains ten to help against the returning party's shields, antidotes, disarms and unbinding. No wave loses resources. The table gives final base resources before any objective award. Each score is successful defences out of 560 scripted attempts.

| Wave | Expedition | Credits | Cap | Preliminary | Final | Fewest distinct winning layouts per seed |
|---:|---|---:|---:|---:|---:|---:|
| 1 | Copper Scouts | 115 | 7 | 460 | 460 | 21 |
| 2 | Lantern Bearers | 125 | 8 | 473 | 473 | 20 |
| 3 | The Grey Oath | 135 | 9 | 384 | 384 | 18 |
| 4 | Cinder Guild | 142 | 10 | 430 | 430 | 20 |
| 5 | Reliquary Thieves | 150 | 11 | 416 | 414 | 19 |
| 6 | The Grey Oath | 160 | 12 | 378 | 367 | 16 |
| 7 | Ash Pilgrims | 175 | 13 | 350 | 346 | 14 |
| 8 | Viper Company | 182 | 15 | 375 | 378 | 16 |
| 9 | The Grey Oath | 215 | 16 | 289 | 291 | 13 |
| 10 | The White Choir | 225 | 17 | 338 | 338 | 15 |
| 11 | Ember Lancers | 255 | 18 | 257 | 275 | 9 |
| 12 | The Grey Oath | 270 | 19 | 161 | 184 | 5 |
| 13 | The Gilded Hunt | 295 | 20 | 202 | 218 | 6 |
| 14 | Choir of Embers | 330 | 21 | 172 | 182 | 6 |
| 15 | Vale’s Last Oath | 355 | 22 | 141 | 152 | 3 |

## Balance findings

The Phase 16 deterministic runner exercises the shipped combat code. Each matrix covers 15 waves, 28 build scripts and the same 20 seeds per wave. Each test begins with minimum prior renown, untrained guards and no objective bonus. Build scripts use an L-shaped route with optional side posts. The editor skips locked or unaffordable pieces, so scripts can converge on the same layout. Pure builds before their unlock leave an empty route. This makes the totals useful for comparing versions, with limited predictive value for human play.

- Preliminary settings held **4,826/8,400**. The shipped settings held **4,892/8,400**. Both CSVs reproduced on rerun. Prices, budgets and capacity changed together, so the results measure their combined effect.
- In waves 12–15 the Archer formation **sentries** already held 74/80 with the proposed price. It held 77/80 after the economy changes. **Veil** with Wraiths rose from 39 to 49 and **keep** with Trolls from 59 to 69. **Legion**, which fits all three in these waves, improved from 22 to 28. The four formations together rose from 194 to 223 holds out of 320. The cheaper Wraith also changed which pieces fit in **hex**, dropping wave 6 from 20 to 9 holds.
- The 16 original scripts held **3,127/4,800**, up from 3,097 under Phase 17A resources. **Pockets** remained strongest late with 79/80. Web traps with adjacent guards and fire, backed by inexpensive Goblins and Skeletons, were consistently effective. Sentries adds an Archer behind those posts.
- Wave 9 introduces a fourth adventurer. The biggest late drop was wave 11 to 12, from 275 to 184 holds. Wave 15 was hardest at 152/560, with at least three distinct winning layouts for each seed. On the final wave, sentries held 20/20, pockets and bastion each held 19/20 and keep held 11/20.
- Pure Archer, Wraith and Troll lines each lost every tested defence after becoming available. A straight formation exposes the Archer in melee and lets trained casters focus on a single threat. Mixed defences had more success. Dense stacking and regeneration showed no runaway victories in these runs.

## Reproduction and evidence

Use Node 24 from this directory in a checkout that also contains the Phase 16 and 17A directories. Browser tests used Playwright 1.62.1 and headless Chromium 156. Set the CHROMIUM environment variable for a system browser if needed. CAPTURES can point to an existing screenshot directory.

| Command | Observed result |
|---|---|
| `node simulate.cjs` | Matched the final CSV. Ten seed-42 campaigns won 15 waves each with reload after every clear, including five scripts using the additions. The objective run earned 45/45 renown. Retry, duplicate settlement, replay and six Phase 16 save migrations passed. |
| `node simulate.cjs --preliminary` | Restored preliminary prices and 17A budgets in memory and reproduced the preliminary CSV. |
| `node tactics.cjs` | Passed sight, shot cap, targeting, hidden units, counter abilities, damage, healing, movement, unlocks, fees, promotions and editor round trips. Loaded each of 15 real Phase 17A checkpoints including victory and checked source keys remained unchanged. Verified the 15 previous inline images by SHA-256 and found exactly three new images. |
| `node browser.cjs` | Reloaded offline from the service worker. Checked the Arsenal, scouting, chapter transition, campaign victory, final reload and switching to the other five modes. Tested layouts at 320×640, 390×844, 844×390 and 1366×768. |
| `node visual.cjs` | Exercised 18 Lab actions and traced the live canvas renderer during Hollow Guard and a patrol variant on desktop and emulated mobile. Both runs drew all nine poses per species and all three effects. Verified the report totals. |

In Hollow Guard both viewports reached the same outcome at 21.2 seconds of simulation time. The Archer fired three shots and the Knight intercepted two. The Wraith resisted eight damage and took one holy hit. The Troll restored five HP before three Firebolt suppressions. Test instrumentation exists only in the Playwright response.

| Browser viewport | Battle canvas draws/s | Browser animation callbacks/s |
|---|---:|---:|
| Desktop 1366×768 | 28.4 | 53.6 |
| Touch emulation 390×844 | 29.8 | 59.2 |

## Saves, offline play and limitations

Open the page online once and let the service worker install before going offline. The new game uses its own cache and storage keys. On first load in the same browser and origin, it copies existing Phase 17A saves, with older fallbacks, and leaves the originals in place. Later saves in the two editions are independent. A new device or browser profile cannot read those local saves.

The visual checks covered headless Chromium and a small encounter. Physical phones, Safari, crowded endgame frame rates and long-session memory use remain unmeasured. The painted poses use timed transitions, movement and particle effects. Automated checks can verify which frames were drawn but cannot judge every transition. At high playback speeds short windups are easier to miss. For the next balance pass, test more map geometries, investigate the wave 12 jump and compare the strongest web formations with open rooms before adding more species.

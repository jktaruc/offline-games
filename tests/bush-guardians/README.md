# Bush Guardians — The Living Bush

Ronin Lab • version 3.0 • single-player browser game

The Living Bush brings illustrated Australian landscapes and distinct silhouettes for all 30 evolutions. Choose Low, High or Ultra in Settings. The rules, rewards and combat are the same as v2.11.

## Start a run

Choose a guardian and a mode. Wombat, Kangaroo and Cockatoo are available from the beginning. Drag in the arena to move. Auto-attacks target nearby enemies. Leave the pink circles, collect hearts, and use the special and dodge buttons to escape danger. Touch the glowing cage in the second wave of each region to gain a companion. After wave three, choose one of your guardian’s three evolutions for the rest of the run.

| Action | Keyboard |
| --- | --- |
| Move | WASD or arrows |
| Dodge | Shift |
| Special | Space or E |
| Pause or back | Escape or P |
| Choose gift or evolution | 1, 2 or 3 |

Expedition takes you through Gumlight Grove, Redstone Range, Rainveil Marsh and Moonfall Vale in 20 waves. A win grants the guardian a crown and unlocks Wildfire difficulty with double seeds. Quick Hunt is a five-wave shortcut to the Hollow Gum King.

The Sanctuary offers seven more heroes, six buildings and three projects. Building upgrades take effect on the next run. The Field Journal tracks the enemies you encounter, your records and the eleven pairs of gifts that grant extra powers. Settings include Assist, larger text, left-handed controls, sound and motion options.

## Reading the fight in v3.0

Look for the white outline and light at your guardian’s feet. A pointed shield shows a ward, a moving dashed ring shows invulnerability and a flash shows a hit. Teal and white mark friendly attacks. Pink circles close in before impact. Pink arrows show the direction of a rush. Enemy shots pass in front of the guardian.

Break a sparkling brass-bound chest for seeds or a seed and a healing heart. The lid lifts after a single hit. A cage with a rounded roof holds a companion. Loot labels introduce up to three seeds and three hearts per run in memory. Reloading the page resets this visual guide. No label counters are written to a save.

To compare visuals, point `PREVIOUS_DIST` at the tagged v2.11 game directory. Run `node tests/bush-guardians/readability.cjs` with each of the arguments `before`, `after`, `matrix` and `bench` in that order. Use `CHROMIUM_PATH` for a system Chromium binary. Captures and measurements go under `tests/bush-guardians/.results/visual/` unless you set `REVIEW_DIR`. The benchmark uses fourfold CPU throttling and software rendering. It measures drawing the same 36-enemy frame in each build.

## Natural Rivals

From wave two, some ordinary spawn slots go to the current guardian’s rival. Watch for the arrows, move across the charge and strike as the hunter recovers. Pairs split up to flank you. Crowned alphas rally nearby hunters and speed up when wounded. A seed thief can take a loose drop for three seconds. Defeat it to get the drop back early. Any seed still being carried when the wave ends is collected automatically.

The Field journal’s Rivals tab shows habitats, attack cues, counters, sightings by region, defeats and alpha defeats. Bosses, side routes, recruitment trials and weekly trials keep their own encounters. Daily trails use the loaned guardian. Assist keeps the warnings longer, caps the number of rivals at two and removes alphas.

## Save and offline behaviour

Keep using the same browser, device and main game address. Your existing save loads automatically, including an unfinished wave. Use **Save & exit** in your current game. If several copies were open during download, the update waits for them to close or reload. Reopen one tab online to retry. Keep only one game open when pressing **Apply update**. Once v3.0 loads, a stale tab cannot save over progress already written by another tab. Reload that tab to read the newer save.

The old preview has its own save. To bring it across, use **Export preview save** on its title screen, then open **Settings → Transfer save** in the main game. Check both summaries before confirming. Import replaces your main progress. **Review previous save** can restore the backup made immediately before the last import. The main backup uses `ronin.bg.wild.1.beforeTransfer`. Save files exported by versions 2.4 through 2.11 and the v3.0 preview are supported.

A single run autosaves in this browser every four seconds of combat, on pause, when the page loses visibility and between waves. Use Pause → Save & exit to keep it. Ending a run banks its seeds and clears the battle. Browser storage is local to the game origin under `ronin.bg.wild.1`. Use one game tab at a time. Clearing site data also clears progress.

Load online first. Wait for **Offline ready** before disconnecting. Service workers require a supported browser and secure origin. A browser can evict the local cache. Use Apply update on the title screen when offered. From version 1, close all game tabs and reopen after the update has downloaded. Changes to cached files require a cache version bump in `bush-guardians/sw.js`.

## Build and tests

Serve the contents of `bush-guardians/` as static files. The game has no install step, framework, CDN dependency, backend, advertising or analytics. It runs with a 2D canvas and DOM controls. The worker and assets use relative URLs so another host may serve it under a subdirectory. Nunito is distributed with its licence in `bush-guardians/OFL.txt`.

Run these commands from the offline-games repository root with Node.js 22 or later. Keep the Git history and the `bush-guardians-2.11-final` tag available for release checks. The game itself does not use Git.

The v3 checks target `bush-guardians/`. Only the tests for isolation and the separate title screen also open the old address. The `v210.json` fixture was exported from the unreleased v2.10 candidate. The other old editions are extracted from Git into temporary directories. The handover test runs each case from v2.11 on a new localhost origin. Boss waves normally exclude rivals, so the combined stress saves add a real rival from the same Expedition to a boss snapshot in the test harness only.

```sh
node tests/bush-guardians/offline.cjs
node tests/bush-guardians/rivals.cjs
node tests/bush-guardians/season.cjs
node tests/bush-guardians/missions.cjs
node tests/bush-guardians/crossroads.cjs
node tests/bush-guardians/talents.cjs
node tests/bush-guardians/balance.cjs
node tests/bush-guardians/tuning.cjs
node tests/bush-guardians/economy.cjs
node tests/bush-guardians/difficulty.cjs story decent 25 fresh 90001
node tests/bush-guardians/difficulty.cjs story clumsy 25 fresh 90001
node tests/bush-guardians/difficulty.cjs story random 25 fresh 90001
node tests/bush-guardians/difficulty.cjs wild decent 25 high 90001
node tests/bush-guardians/difficulty.cjs legend decent 25 high 90001
node tests/bush-guardians/difficulty.cjs legend clumsy 25 high 90001
node tests/bush-guardians/play.cjs
node tests/bush-guardians/play.cjs weeks
node tests/bush-guardians/play.cjs quick,story,wild,legend idle,circle,hunt 6
node tests/bush-guardians/play.cjs economy
node tests/bush-guardians/forge.cjs
node tests/bush-guardians/recruit.cjs
node tests/bush-guardians/living.cjs
node tests/bush-guardians/legacy.cjs
node tests/bush-guardians/transfer.cjs
node tests/bush-guardians/assist.cjs
# Requires Playwright and Chromium. The upgrade check uses the local bush-guardians-2.11-final tag by default.
node tests/bush-guardians/browser.cjs
node tests/bush-guardians/update.cjs
node tests/bush-guardians/editions.cjs
node tests/bush-guardians/handover.cjs
# In a disposable desktop session with Chromium and Xvfb
xvfb-run -a node tests/bush-guardians/handover.cjs installed
node tests/bush-guardians-v3/parity.cjs
node tests/bush-guardians-v3/floors.cjs
node tests/bush-guardians-v3/evolutions.cjs
node tests/bush-guardians-v3/preview.cjs
```

The offline test runs the service worker with an in-memory cache and refuses network access after installation. The smoke test checks all 30 evolution choices and serialisation during the last boss. The longer simulation runs six seeds per controller, mode and guardian. It uses scripted movement and a 30 Hz update rate. These checks do not establish device performance or human difficulty.

Before wider release, check cold offline launch, simultaneous movement and actions, rotation, audio and background restoration in standalone mode and in Safari on a physical iPad mini 4 and iPhone.

## Guardian Trials and Living Bush 2.4

**To move your game to another browser or site**, open Settings → Transfer save on the original title screen. Export the save, then import the JSON file from that menu at the destination. Confirm the guardian count, seeds and current run before replacing progress. The destination keeps one undo copy. Saves remain local and the two browsers continue independently. A suspended 2.3 run retains its earlier event and weapon rules until the next run.

**Recruitment.** Bank the mission listed in Missions, then play a trial with the loaned guardian. You can retry for free. Pay the recruitment fee after passing. Already recruited guardians stay available and can replay trials for the Seven trials badge. Trial runs never pay farming rewards. The seven trials cover spring purification, a fire rescue, burrow defence, a night ambush, an escort, a duel and a three-stage encounter.

**Weapon forge.** After evolving, combine gifts in a campaign or Endless. A guardian can supply a signature ingredient. Check Journal → Forge for recipes. Each run supports two forged weapons.

| Weapon | First ingredient | Second ingredient |
| --- | --- | --- |
| Thunderang | River boomerang or Kangaroo | Storm spark or Cockatoo |
| Toxic Cyclone | Adder fang or Platypus | Rain stone |
| Inferno Barrage | Barbed bark or Echidna | Orbiting embers |
| Glacial Rupture | Cracked earth or Wombat | Cold snap |

**Living world.** Watch for carriers, wildlife rescues, bushfires, flash floods and elite raids on the third and fourth waves of a region. Daylight fades as the run advances. Watch for flanking attacks, healers and shields. Break the blue armour plates to stun a boss. Gold seeds, white crosses on hearts and red enemy markers remain distinct during effects.

**Legacy.** Play two story chapters per guardian across campaign runs. Rescue and equip a bilby, numbat or sugar glider. Build a creek terrace, then add a lantern arch, lily pond and wattle walk. Weekly milestones reward campaign waves, side routes and wins separately from the Weekly boss.

**Endgame.** Clear Wildfire to unlock Legendary. Survive 20 waves for triple seed earnings. Boss armour returns in the second phase. Earn prestige crowns with 1, 3, 6 and 10 distinct Legendary champions. Progress carries forward.

**Test coverage.** The economy simulation reports base seed harvest before story and weekly bonuses across 15 starter runs per mode and controller. The recruitment tests include free retries, objective completion, failed strategies and reward isolation. The release targets Safari 15 on the iPad mini 4. Low graphics limits the update rate and simplifies drawing. Use portrait and landscape layouts, then check on hardware before making device performance claims.

## Crossroads 2.3

After waves 5, 10 and 15 in Expedition and Wildfire, choose one of two routes or stay on the main path. Each route can be taken once per campaign. Timed challenges take place during the next wave. If you run out of time, survive the rest of the wave to continue. Look in **Journal → Routes** for completed tracks.

| Route | What to do | Reward |
| --- | --- | --- |
| Crystal cave | Collect three crystals in 24 seconds and avoid falling rocks | 45 seeds before bonuses |
| Hidden glade | Dodge through two locks and touch the cage in 24 seconds | Rescue the local companion early and recover up to 3 HP |
| Lantern market | Buy one item from Pip with seeds earned during this run | Healing, two rerolls or extra maximum health |
| Ember den | Defeat the crowned brute in 25 seconds | 12% more attack power for the rest of the run |

Complete all four routes over at least two campaigns to reveal the tenth guardian. Recruit it in **Missions → Recruit** for 400 seeds. Completed routes count even if you lose later. In **Upgrades → Projects**, build Wayfinder posts for 375 seeds to swap one route offer per campaign, Market awnings for 650 to save five seeds per purchase, and a Firefly garden for 950 to add six seconds to timed challenges.

Select a guardian and open **Talents**. Discover a form to choose between two paths with different strengths and drawbacks. Discover a second form to choose one of two skills on that path. You can switch for free before a run. Changing paths clears the skill choice. Collect all three forms and win a campaign with that guardian to equip its mastery skin.

Watch for three types of elites beyond the first region. Fan shots spread out, flares erupt in a marked circle and armoured enemies can absorb a hit. The Ember den brute absorbs two hits.

Open **Missions → Daily → Weekly boss** to face a boss with a fixed guardian, evolution and gifts. The boss and hazard rotate on Mondays at midnight UTC. Your first win each week earns three stars. Replays can improve your local best time. Daily and weekly challenges disable Assist, talents and building bonuses. The weekly guardian's loaned form does not count as a discovery.

The weeks test compares three controllers on 108 consecutive weekly challenges, checks that stationary play earns no victories and verifies that active steering and dodging outperform circling.

## Missions and recruitment 2.2

Open **Missions** from the title screen, pause menu or results. Track a goal to see progress at breaks. Every mission progresses whether tracked or untracked. Wins, losses and voluntarily ended runs all bank progress. A saved run shows progress in advance, with rewards available once it ends. Previously recruited guardians stay available, and recorded discoveries, boss defeats, best chains, companions and crowns count towards recruitment.

| Guardian | Recruitment goal | Seeds |
| --- | --- | ---: |
| Platypus | Choose a first evolution after wave 3 | 40 |
| Koala | Rescue two different companions | 65 |
| Echidna | Defeat five bosses across runs | 85 |
| Tasmanian devil | Chain 90 defeats within a single wave | 110 |
| Quokka | Discover six distinct evolutions | 135 |
| Cassowary | Win campaigns with three different guardians | 160 |
| Thylacine | Complete four different routes | 400 |

Three daily missions rotate at midnight UTC and use the device clock. A saved run keeps the goals from the date it started. Each completed daily mission awards one star. All modes except recruitment trials count unless the goal specifies one. Daily Trail still lends a guardian without permanently recruiting it.

For each guardian, try all three forms and earn a campaign crown to gain one permanent mastery star. Daily and mastery stars unlock Golden leaves at 1, Billabong bubbles at 4, Shooting stars at 9 and Twilight butterflies at 18. Select one in **Missions → Trails**. The stars stay in your collection and the trails are cosmetic.

The mission tests cover eligibility and payment, old saves, daily combinations, automatic rewards, midnight rollover, completed missions on defeat, duplicate banking and mastery.

## Combat and loot update 2.1

- Gold seeds and healing hearts have bright outlines, separate landing spots and matching pickup totals. A white cross marks healing. In Settings, Loot labels toggles the short SEED and HEAL captions. A maximum of three captions appears at a time. Low graphics reduces particles and keeps the outlines and warning indicators.
- From the first boss in Expedition and wave three in Wildfire, a row of red circles anticipates your path. The row stays put after it appears. Stop, reverse or dodge through. Elite enemies in later regions telegraph a three-shot fan. Watch for the marked eruption and outward volley as later bosses change phase.
- Healing between waves falls to 1 HP after the first region. Defeating a boss restores 4 HP before the next region. Spring adds 1 HP per level after even waves. Hearts restore 2 HP on waves 1 to 4 and 1 HP thereafter. Assist retains full recovery and omits the new attack patterns.
- Bosses take up to two direct hits per projectile spread per pass, including a separate return pass for boomerangs. Wombat and Echidna special protection is limited to 30% of cooldown. Koala and Quokka heal less often or for smaller amounts. Frenzy caps contact damage at 1. Kangaroo, Cockatoo and Platypus have more health and stronger early attacks.
- The combat test accepts mode, movement, run count per guardian, building level (0, max or assist), first seed and simulation rate. For example, `node tests/bush-guardians/play.cjs story,wild circle,hunt 5 0 960 60`. The circle controller uses specials, takes the first gift and never dodges. Hunt picks preferred gifts, steers around enemies and dodges marked areas. Both use all ten guardians and select evolutions by seed.

## Rise of the Wild 2.0

- **Combat.** Every guardian has three animated evolutions with a new combat ability. The blue meter tracks experience. Each level adds 3% attack damage. Every ten consecutive defeats earns two seeds. Dodge through sparkling objects to smash them. Choose from 26 standard gifts, including two legendary gifts, and check the journal for combinations. Three repeatable choices keep long Endless runs going when the standard pool is depleted.
- **Regions.** Use burrows to shelter from falling branches, cross hot sand quickly, dodge poisonous flowers, and watch the tide. The Hollow Diprotodon, Infernal Megalania, Billabong Leviathan and Hollow Gum King each have three stages. In Wildfire, additional hazards appear ahead of your path.
- **Sanctuary.** Tap to walk or use WASD. Approach a character, shop or the campfire and tap it or press E. Collect three Kakadu plums and trade them at the market for 10 seeds or 40% off a building upgrade. Bank another 20 defeats to regrow them. The title screen seed counter provides direct access to the upgrades menu.
- **Daily Trail.** Everyone gets a preset hero, arena, seed and base stats for the UTC day. The date follows the device clock. Runs retain the date they started on. Each defeat earns 10 points. Each of the first four waves adds 200 points, and your longest chain earns five points per defeat. Victory adds 500 points and 20 per remaining HP. Records stay in this browser.
- **Endless.** Regions repeat with stronger enemies every cycle. Play until defeat or bank seeds by retiring. Track personal records, 18 badges and the 30 discoveries in the Field Journal.
- **Controls.** The One thumb setting enables double-tap dodge and automatic specials. Open Move controls to drag, reset and save each layout independently by handedness and screen orientation. Vibration depends on the browser and hardware. Low graphics targets 30 FPS and cuts decorative effects.
- **Saves.** The previous save key is retained. Existing runs inherit their enemies, timers and progression. Wombat Fortress maps to Iron Fortress and Molten Core maps to Magma Burrower. New terrain is generated at the next wave. New records for chains and evolutions start with this update. Finish a run or retire it to record discoveries.

The season regression suite in tests/season.cjs includes a synthetic v1 save produced with the original engine, plus checks for the daily challenge, 145 Endless wave transitions, stacked gifts, rescues, evolution behaviour and boss phases. The balance suite uses scripted controllers, not human player statistics.

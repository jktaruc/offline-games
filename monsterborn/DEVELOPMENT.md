# Greenmire playtest notes

Phase 12 has a [playtest record](PHASE12.md) and a [player change log](CHANGELOG.md). Start there for the latest branch, test commands, save format and release gate.

Development follows the acceptance goals in ROADMAP.md. Each numbered entry records the implemented increment. Browser checks use Python Playwright, headless Chromium and isolated local storage. Run `python -u tests/journey.py` for repeatable encounters and `python -u tests/playtest.py` for the opening campaign and offline release upgrade. Screenshots go to captures. The scenario harness uses in-memory state setup for later content and genuine mouse, touch and keyboard input. Human acceptance, balance and physical phone performance remain open.

## 2 · Match world lighting and sprite motion to the campaign

Corrected inverted daylight, scaled evolved animals and shadows, tied higher-form animation to movement, and fixed weapon mirroring. Removed the public chapter guide, hid undiscovered gear and later forms, and kept the art previews and preview save at ?dev=1. Checked the title, a new campaign and resume at both sizes and inspected paired walking and attack frames across eight locations. Original sheets and collision data remain intact.

## 3 · Add committed strikes and optional field discoveries

Melee impacts now follow the swing. Predators, armoured enemies, ranged parties and orcs commit to a direction before release. Wounded boars retreat, slimes flee and Ash scouts flank. The camp, gallery, stone and bog iron reward exploration once. Both browser sizes passed discovery and reload, wind-up evasion and delayed player damage. A late dodge deliberately missed the window in the first test. Retesting used the visible wind-up. Review group difficulty in person.

## 4 · Reward behaviour and specialist evolution

All existing forms and trial thresholds remain available. Survival with weapons, skill impacts and knowledge, stealth and rescue unlock four alternative traits. Equip one on an evolved character. Each tier-three form can choose permanent mastery at level 18 through its matching deed. Mastery excludes the crown, retains the original skill and strengthens it. Tested an original Elder rite, Berserker mastery, Shaman focus and persistent stats on desktop and touch. Full organic progression and every combination of traits still need balancing.

## 5 · Give companions memories and field duties

The snared wolf near the northwestern tents can be freed with food, shelter or authority. Trust and temperament govern retreats and dangerous assignments. Local work grants experience, scouting reveals the trail, patrols maintain the totem, and only nearby companions gain kill experience. Tested rescue, naming, a refused hunt, food, gathering, experience and save identity on both layouts. The management controls use the existing Followers tab. Individual companion story arcs remain limited.

## 6 · Negotiate and contest the borderlands

Ash Hollow, North Pack, Reed Kin and Mire Clan have independent trust, terms and outpost stores. Banners or Ssarak offer trade, treaties and demands backed by authority. Traditional boss naming stays available through victory. Tested Ash trade, loyalty, finite stores, resupply accounting and conquest persistence on both layouts. The conquest scenario forces the final damage event. The other chiefs use their existing combat encounters. Frontier ownership is local to outposts.

## 7 · Let Eastford choose peace or retaliation

The east road now has a trader, farmer and watch. Trade and repairs improve standing, while theft and tribute bring hunters. Supply trade, winter relief and a treaty can replace mandatory human kills, raids and the final siege. Existing hostile quests remain. Tested commerce, a peaceful winter, a seeded final negotiation, campaign completion and a caravan raid on both layouts. A neutral knight correctly ignored the old hostile test, which now uses a hunter. Eastford characters reuse the human atlas. An interrupted siege restarts after a short delay.

## 8 · Put settlement choices at the farm and forge

After the first expansion, stock meals, welcome families within bed limits, feed a temporary watch, send allied supplies and invest in permanent equipment. Camp production uses the existing workers and active play clock. Verified meals, beds, watch damage reduction, blade upgrades and reload at both sizes. The original building and defence loop remains available. Human playtesting should check prices and pacing.

## 9 · Simulate wildlife and the east road during active play

Regional activity starts at quest 3 with a seeded turn every 20 seconds of play. Hunting and migration affect encounter composition. Nearby wolves can hunt boars without awarding player credit. Patrols, defensive strength, shared trade and contested market control influence the travelling trader and local encounters. Posting a watch temporarily protects market prices. Only the market changes hands automatically. Camp growth and named territories still require decisions in person. Combat, wandering and loot retain the original random generator.

Desktop and touch checks passed. After reload, identical active time at 30 and 120 updates per second produced the same regional outcome. A 10,000-turn replay observed all three independent control states and seven pack sizes. The sample save grew from 4,352 to 4,357 bytes. The isolated loop took under 7 ms on this host. A tight render loop initially produced pauses over 350 ms. In the final concurrent regression run, browser-paced samples with 33 mobs on desktop took 1.8 ms median, 7.3 ms at the 95th percentile and 14.3 ms maximum. Touch emulation measured 1.1 ms median, 10.4 ms at the 95th percentile and 59.2 ms maximum. This last outlier merits device profiling. Reported JS heap was about 30 MiB. These are 80 scripted frame calls per viewport, excluding display and compositor time. They cannot establish sustained performance on a phone.

The integration pass also moved banners outside the leaders’ normal aggression ranges and separated the bog cache from a rescue. It checked a real pack treaty, companion evolution through training, recovery from defeat, restoration of the village pause, and hostile status for rescue guards and raiders. Regional news stays local. No world catch-up runs while the game is closed.

## How to playtest the branch

From the extracted folder that contains monsterborn, run `python3 -m http.server 3000 --bind 127.0.0.1` and open [the campaign](http://127.0.0.1:3000/monsterborn/). Wait for the offline confirmation. On an existing installation, reload once after the newer worker activates. Saves are local to the browser and origin. Keep using the same hostname and port to resume.

The [development title](http://127.0.0.1:3000/monsterborn/?dev=1) has a separate **Start field test** button. It places Moss, a level 8 goblin, beside the elder with Briar, one hut, a farm, a forge, supplies and two available rites. This is a prepared starting state. **Resume field test** continues this slot. **Reset field test** replaces only that slot. The main campaign and woodland preview retain their own keys. All three slots stay on the device.

| Try | Watch for |
| --- | --- |
| Speak to Elder Gobb or select Shaman from the trial first | Read every line, then check the new silhouette, ability and next trial |
| Walk to the farm south of the fire, then the forge southeast of the totem | Compare worker output before and after a meal, and inspect the new equipment costs |
| Follow the north trail past the tents | Help the injured wolf, name her and try giving orders at the totem |
| Go north to the pack banner or east to Ash Hollow | Trade twice and agree terms, or challenge a leader. Check the consequences after saving |
| Keep walking east past the market | Follow the travelling merchant, protect the market and see whether the next price changes |
| Meet Nell after settling matters with the pack | Buy iron twice and pledge safe passage. On a separate run try raiding the caravan |

The checkpoints intentionally leave the last release and the Phase 1 branch intact. For automated upgrade checks, use a Git checkout containing c7869e1 and c88c677. The standalone game archive does not contain Git history. Python Playwright and a system Chromium executable are required for the automated suites only.

## Integration review

The service worker uses offline-games-monsterborn-phase9-04. The upgrade checks install c7869e1 and c88c677 in separate browser contexts. Each creates two saves using the old UI, updates the worker and reloads offline. The test compares the stored strings before resuming, opens each slot and confirms the unrelated cache survives. It also verifies missing stat defaults, a named villager, a follower, legacy equipment, the cut and rescued lists, stored speed and trial progress. Representative offline histories cover Goblin, Shaman, Assassin and King. The test does not cover every historical save.

Testing the field start revealed a mobile click passing through the Talk button and dismissing the elder's first line. The pad and canvas now handle each press once. The real offline client checks the opening line of the rite, the transformation, a field-test reload and preservation of the two older slots. The ordinary title hides all three development entry points. All 19 embedded image payloads match the release.

The Phase 1 route starts from a new game on 1280×800 desktop and an emulated 390×844 phone at scale 3. It includes keyboard, mouse and touch, narrower and landscape layouts, the trial, gathering, visibility and village spacing. The separate scenario suite runs at 1000×680 and 390×844. It covers the later decisions using focused setups, including the settlement and final peace negotiation, plus route probes for all 15 interaction sites. There is no claim of an uninterrupted full campaign or of device frame rates.

### Open playtest gate

- Review clips of individual strikes, encounter frequency and escape options with human players. Check real iPhone and Android safe areas, low-power performance and touch accuracy.
- Compare the long-term costs of mastery, the crown and the four traits. A permanent mastery is an alternative final rite. Taking it closes the crown path on that save.
- The prototype uses the current art sheets, four territorial groups and one human settlement. The human professions reuse combat silhouettes. Companions have trust, temperament and jobs but limited personal histories. The world model moves one trader and contests one market. It does not simulate distant settlements at full detail.
- Validate pacing from a fresh save before the timed Phase 10 demo. No release or main-branch update is part of this playtest.

## 10 · Demo validation

Run `python -u tests/demo.py` for focused scenarios at 1152 × 768, 390 × 844 and 360 × 800 alongside the two suites above. These viewport checks run in Chromium. A phone emulation pass cannot measure device heat, battery use or physical touch comfort.

### Foundation

A fresh real-time campaign from the prior release reached an early rite in 241 seconds using a known route, mouse and keyboard with no game-state grants. This is a lower-bound traversal. A companion absorbed most danger, sustained attack felled trees unintentionally, and a previously solved quest played contradictory advice. Corrected the dialogue, combat hold, naming prompt and auto-targeting. Added a 130 ms attack buffer, committed charges and a longer heavy recovery. Old saves use the same keys and original gear values. Check charge avoidance and hit, naming cost, held attacks and deliberate harvest in addition to the opening, migration and journey regressions. Balance remains a human playtest decision.

### Signature experience

Compared six poses at identical pixel scale before changing the interface. Evolution uses existing transparent atlas cells. The panel shows lineage, immediate options, original counters, optional qualifying deeds and the selected attributes. The rite saves the new body first, then plays a 2.7 second field effect. Tap or a key skips the presentation. Reduced motion bypasses it. A different qualified branch needs an explicit choice. Tested the original and alternate paths, skip, persistence and current-form HUD at three sizes. Human reviewers should compare time to qualify on each branch.

### Identity and companions

The pause menu and follower roster now distinguish the reputation earned through service from the respect commanded by a powerful form. The higher value backs negotiations. Trust, relief, territory and skilled leadership open opportunities, including one more companion slot. Companions avoid starting fights with passive wildlife and use staggered route checks when the direct line is blocked. The field role changes target range, pushback or slowing. A solo scout can report discoveries to the elder and the northern banner offers a peaceful route earlier. The later campaign still has shared objectives. Check spontaneous fights, duties, injuries, trading, solo progress and a saved party after a change in standing.

### World, mobile and release checks

The pause menu lists carried gear and supplies. The music and sound effects sliders persist independently under `monsterborn.sound.v1`. Effects start at 45% and the score starts muted. An input gesture starts the local Web Audio graph. The mix, speaker volume and repeated cues still need listening tests on phones. Map taps after meeting the elder walk to visited ground. A hit interrupts the trip. The map does not teleport the player. A supplied ally now displays its stores.

The meadow test at (79, 49) isolated an apparent square in the ground layer itself. Dark forest floor extended under one tree and was visible through its faded crown. Sparse trunks now use the meadow surface and keep their collision. A 47-frame draw trace and a paired view with scenery suppressed showed continuous grass. The original reporter's image is unavailable, so compare any recurrence with a capture of the location and input. The small thrown rock and target brackets are intentional.

On the release candidate all three Playwright suites passed. The offline test now also upgrades c57e8c8 and 18ae0fd. The cache is `offline-games-monsterborn-phase10-04`. A second unseeded mouse and keyboard run reached the elder at 65 seconds, rescued a companion at 70, built at 160, evolved at 175 and negotiated safe passage at 240. It used a known route, read-only targeting assistance and real elapsed time with no state grants. It followed a different quest order than the baseline. The solo and late-game scenarios used fixtures. The two runs cannot establish the length of a blind playthrough.

The moving village sample in headless Chromium averaged 59.6 FPS at 1152 × 768, 50.0 at 390 × 844 with device scale 2, and 59.4 at 360 × 800 with scale 1. The middle sample had a 100 ms frame. Each sample was about 16 seconds. Hardware, thermal performance and sustained frame pacing need device testing.

**Human gate.** Run a blind rescue route and a separate solitary route. Record time to first equipment, first purposeful harvest, first choice of ally, rite and border decision. Check the first wolf with actual thumbs, the high-density frame hitch, sightlines under pines, the readability of each rite and whether allies decide the fight too quickly. Preserve existing trial counters until those comparisons are in.

## 11 · Adventure playtest

### A · Interaction and field fixes

This medium-sized pass reuses the current target, grid, site objects and HUD. Acceptance requires a visible gap between attackers and the player in an open field, a free escape, the same object from label to arrival, intentional gathering, both trial routes and no automatic walks through unexplored tiles. Travel changes and incoming hits cancel the approach. Contextual actions keep a live object reference excluded from saves. Existing cave and trail transitions retain their collision checks. Citizens and companions yield locally. The player never collides with a wall of enemies.

Run `python -u tests/adventure.py` with the original three suites. Its browser scenarios at 1060 × 705, 390 × 844 and 360 × 800 check a crowded attack, moving Search and Help, cancellation, alternative credit, rank progress, saved mute, fog and map cancellation. In the overlap reproduction, the nearest wolf centre moved from two pixels away to 33 after settling. Closely packed sprites may still overlap at the edges. Authority progress is in the existing pause menu. New profiles start with music at 10% and effects at 45%. The first input unlocks audio. Saved zeroes are honoured.

All four suites passed for 11A, including the opening, village, trial, 15 site approaches and five offline upgrade histories through 0de93bc. The short viewport cases use Chromium emulation.

### B · Evolution

This medium-sized pass keeps the existing tree, counters, original portraits, skills, sound and 2.7 second rite. Acceptance requires a fresh campaign to a first rite, unchanged original trial thresholds, tested alternative credit, distinct combat benefits and a skippable reveal. The known-route run on 7e35688 reached Fern at 67 seconds with one kill, level 3 and authority 2. It reached level 6 by 167 seconds and Shaman at 207 seconds with nine kills, 14 casts, six distinct foes hit and no deaths. Movement occupied about 44 seconds. Fern cost two meat, the hut eight wood and a shared meal one meat. The first return to Gobb at 174 seconds was premature. No grants or time acceleration were used. A blind 20–35 minute target remains unverified.

Echo hits now appear alongside the original cast count. The tree displays deed progress and branch techniques. Strong opponents, loyalty and knowledge offer additional ways to qualify without fabricating traditional counters. The Hobgoblin lineage can pierce armour while armed, Shaman magic heals a nearby companion on a successful hit with a five second cooldown, and Sneaks have improved concealment and an opening bonus. The original first-form abilities and equipment are retained. The rite calls out the new technique separately from the stat line. Later forms inherit the original branch.

The opening and 11A-to-11B offline upgrade passed alongside journey.py, demo.py and adventure.py. Checked a 98-frame Shaman reveal and phone trial screenshots. Comparisons between branches in the new scenarios use controlled setups.

### C · Warband in the field

This larger pass builds on existing species, trust, duties, movement, combat and level 6 companion evolution. The previous single pursuit loop had no field command or reserved attack position. Acceptance requires all six orders at phone and desktop widths, room to move, retreat for the injured, no hits through solid obstacles, an end to failed pursuits and unchanged village work and saved identities. Party limits stay in place.

Open Party or press R after recruiting. Follow allows local fights. Attack focuses an existing target or waits for a tap on an enemy. Defend prioritises nearby threats, Hold keeps each post, Retreat breaks contact and Regroup brings the party back before returning to Follow. Changing orders affects only travelling companions. Active orders reset on reload. Names, trust, temperament, experience, wounds and settlement duties use the existing save fields.

Wolves flank, scouts move quickly, goblins protect, spiders slow, orcs strike heavily and lizardfolk brace. Approach points and path searches are staggered. An unsuccessful chase after lost progress triggers a temporary avoidance period. A companion earns two XP on its first damaging contribution per enemy alongside the existing kill and work rewards. The control shows the current order and opens the roster even when its label changes.

The browser scenarios cover 2, 4 and 6 companions at desktop and both phone widths. A sealed boar checks that an unreachable target takes no damage and the group abandons the order. The real-time profiler sampled solo and paired movement, then four and six allies against four opponents. In short Chromium samples with six allies the averages were 50.5 FPS at 1060 × 705, 40.5 at 390 × 844 at double density and 59.5 at 360 × 800. The slowest single frame across the samples took 133 ms. These are emulated stress cases. Two four-ally samples ended with one companion down.

**Human gate before 11D.** Check the first rite on an unfamiliar route, giving orders with one thumb, keeping track of Fern in crowded melee and whether the new XP award makes level 6 arrive too quickly. Large parties, branch balance and sustained physical device performance remain open. Keep the existing recruitment caps and progression until that feedback is in.

Run the four Playwright scripts from this folder with Chromium installed. The service worker suite uses Git history. Seven browser upgrades from c7869e1, c88c677, c57e8c8, 18ae0fd, 0de93bc, 7e35688 and 44eb4d7 to phase11-03 preserved the campaign and preview, left an unrelated cache alone and passed offline resume and resave. All 19 embedded image payloads matched 0de93bc.

All four suites passed on the 11C candidate, including the desktop and touch routes, unreachable target checks at three widths, duty and injury checks and all 15 existing site approaches. Checked the 153-frame combat and regroup clip and the roster on narrow screens.

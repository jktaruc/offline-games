# Greenmire · Phase 12 playtest record

## Baseline

The workspace began at d3c7b63. GitHub main and ronin/monsterborn-phase11 both pointed to 3838071f6d71c75673f6893fdd02454135f5b5b4, worker phase11-03. Created ronin/monsterborn-phase12 from that main. GitHub [Pages run 69](https://github.com/jktaruc/offline-games/actions/runs/50165185808) confirmed successful build and deploy jobs for that SHA. The public Pages host returned HTTP 403 through the environment proxy. The live response remains unverified. No repository AGENTS.md or installed Ronin Lab specialists were found.

Before game changes all four Chromium Playwright scripts passed, including seven Git-history worker upgrades, the desktop and touch opening, fog routes, injuries and tactical scenarios. The latter use focused fixtures. Keep the distinction between campaigns and scenario setups.

- One HTML document contains game logic, 19 image payloads, CSS and synthesised audio. The old worker serves cached HTML first, immediately claims clients and lacks an update listener in the old page. A new worker alone cannot put a banner inside an already executing legacy page or ask it to save. Never force navigation of that client.
- Sprite feet already drive depth. Only some canopy frames use the alpha mask. Other structures approximate overlap against just the player. Tags are drawn beneath foreground objects, and party names disappear in larger fights. Direct taps on resource tiles suppress enemy selection.
- A* and travelling formations exist. Check off-centre starts, stale moving targets, long follower detours and melee through cover. Keep manual movement able to break a chase. Party already dispatches six orders but pauses play.
- Existing sites include the gallery, abandoned camp, Echo stone, bog iron, Fern and tribal banners. The map supports fog and walking on seen ground. Its changing legend shifts controls. Extend these systems in place.
- Existing followers have saved IDs, temperament, loyalty presented as trust, duties, combat roles and automatic level-six forms. Standing and physical authority already affect negotiations. All three early lineages have specialist moves, alternate deeds and a transformation sequence. Preserve established trials and existing late-game systems. Later expansion is gated.

## 12A · phase12a-01

- **index.html** adds a non-pausing command strip to the active order button. Warband or R opens the full roster. Circles identify followers, chevrons mark aggression, brackets identify a selected target, diamonds mark unengaged creatures. Names draw after scenery and avoid other names. The existing foot order and atlas alpha masks now cover structures, stone, targets and companions. Pursuit, separation, melee obstruction and long path searches were adjusted. The first elder conversation now grants the two promised rations once. Existing saves retain their inventories.
- **sw.js and index.html** pin the whole game document to one version, use network first with a matching offline copy, and retain static icons and manifest per build. The previous page receives no forced navigation. On Phase 12 clients the waiting worker offers a save-first update or applies automatically at the title. A failed save leaves the campaign open. Checks resume after one minute in the background or on reconnect. First migration from Phase 11 or earlier still needs a normal navigation after activation.
- **Playwright** passed the eight historical upgrade checks through 3838071, the opening on desktop and portrait, demo, journey and adventure scenarios. updates.py also cached and resumed 3838071 offline, then exercised a failed storage write, retry, one reload, offline play and automatic title takeover using successive build identifiers. field.py exercised cover, direct targeting, orders and the roster at 390×844, 844×390, 768×1024 and 1280×800. The first phone capture exposed the offline confirmation covering Defend. It now hides with the strip open.
- **trail.py** extends the actual opening with a seeded clock and read-only path and quarry assistance. No state grants. The run freed Fern, used six commands, found the Echo stone, struck six distinct foes in seven casts, harvested eight wood, built a hut, became a level 6 Shaman and reloaded with Fern at level 2 and 30 XP. Checked captures including the cave trail, Pip, cover, both wolves, six fighters, active orders, tracker, rite and update banner. In a concurrent 33-actor sample the desktop/phone frame-call medians were 1.4/1.1 ms and maxima 29/105 ms. These short samples exclude compositing. Monitor large-party frame spikes on device.
- **Review** the first tap after backgrounding, combat labels and safe areas on an installed phone. The next checkpoint is the northern trail. WebKit download and physical iPhone testing remain open.

## 12B · phase12b-01

- **index.html and sw.js** add a meadow spring, paw prints, a ruined arch, fallen wood and a trapper’s trail. Heartwell permanently adds six health. The pack supplies two meat and reveals the snare. Each uses the existing discovery flags and saves once. The terrain grid, RNG stream, collision and quest positions stay intact. Scenery reuses the project’s embedded terrain, props, details and buildings. The stepped shoreline, prints and field marks are original canvas drawing code for this project. No new third-party art or asset licences.
- The existing map shows discovered roads, camp and town markers, a quest label, known factions and a list of destinations. Tap a place to walk the explored trail, then use Search on site. Feedback occupies a fixed area. The short landscape layout keeps the map and controls side by side.
- **tests/field.py** walked to the spring, interacted, reloaded and verified one-time health, then opened the pack. Passed on all four sizes. Reviewed the map, spring, northern meadow and mobile layouts. A level-one fixture also earned a level during the discovery, yielding 106 HP including the normal ten-point level increase. **trail.py**, **adventure.py** and **journey.py** passed through the rite, fog, gap, focus, duties and 17 site approaches. The 33-actor sample measured 1.7/1.0 ms desktop/phone median, 7.2/6.0 ms maximum. Next review the visibility of the paw prints on small screens, then bonding.
- **tests/updates.py** now serves real 3838071 and 4893313 before deploying the working tree. The waiting banner, failure, retry and offline reload passed from that cached 12A revision.

## 12C · phase12c-01

- **index.html and sw.js** extend the roster with atlas portraits, HP, XP, growth, role, order, trust and loyalty. Bond uses individual dialogue and shared meals. A scout signals distant threats. Reed, west of Heartwell, accepts news of the pack, a report of Fern’s rescue or a promise of protection backed by authority and a goblin rescue. She heals a nearby wounded ally. Existing recruitment, roles, injuries and jobs remain. Shared wins raise trust and devoted companions gain a combat bonus.
- **Save format 2** adds follower history in the existing slots. Unversioned saves keep all stats, trust, IDs and forms. New memories start at zero. No old wins or rewards are invented. The existing loyalty number remains the trust score. The separate loyalty grade reflects that trust and shared history.
- **tests/field.py** recruited and named Thyme, shared food, saved, reloaded, verified no duplicate and observed healing from a controlled injury on all four viewports. The trail replay again reached Shaman in seven casts. Adventure and journey scenarios passed, including 18 site approaches and old training and recovery. The 33-actor medians were 1.6/1.5 ms with a 57 ms worst sample. The 11 → 12A → 12C upgrade passed. Reviewed the portrait roster, mobile quick strip and a two-ally battle. Combined XP notices and moved close locked targets away from the edge of the phone camera. Check six-member readability and pace in person before release. Next focus on authority and evolution.

## 12D · phase12d-01

- **index.html and sw.js** expose authority on the portrait. Existing physical authority and rank thresholds remain. A champion victory and 12 armed hits can raise standing. Authority 3, trust 65 and the active totem unlock delegation from Bond. The old duty safety and refusal rules still apply.
- Each existing branch explains its strengths and limitations. The new Heartwell route replaces just the first Shaman condition. An evolved follower can choose a second permanent rite with 75 trust and either three shared victories or level seven. Briar changes the role to Sentinel, including for a healer. Echo takes the stone discovery and retains the role. Both preserve the same follower. Wolves use the existing Alpha atlas at a smaller scale. Other species retain their current art with a rite mark. No third-party assets.
- **tests/field.py** walked the herbalist to the spring and the stone for the Shaman requirement without casts or kills. The later fight starts with a level-five Fern one XP short. An actual attack order led to the level-six transformation. The test chose one adaptation per viewport, observed a Sentinel brace or Echo slow and magic return, delegated training and reloaded the same ID, history, health limit, trust and job. Both choices ran twice across the four sizes. The first captures revealed a narrow text column and an oversized wolf. Rechecked the full-width form details and the smaller silhouette. The controlled-clock capture now waits for a drawn frame after a canvas resize.
- **tests/playtest.py** checks migration to version 2, previous follower stats, equipment, quests, maps and old save slots. All eight historical cache upgrades through Phase 11 passed. The campaign and separate field test also resumed offline from a plain static server with the normal animation loop. **tests/updates.py** checked a cached Phase 11, Phase 12A and the candidate, including failure and retry. The title-only follow-up deployment changes the build identifier to exercise automatic activation.
- The extended **trail.py** route finished with seven casts, six distinct skill targets, eight wood, one hut, a level-six Shaman and level-two Fern with 30 XP on reload. The shorter campaign covered touch and desktop. **demo.py**, **adventure.py** and **journey.py** also passed. Their focused scenarios include two, four and six companions, recovery, original rites, legacy jobs, trade, diplomacy and outpost control. A conquest fixture supplies the deciding damage. There was no full campaign through village conquest. The 33-actor desktop and portrait frame medians measured 2.0 and 1.3 ms, p95 6.5 and 6.1 ms, maxima 24.8 and 8.2 ms. These concurrent browser samples exclude presentation and device overhead.
- **Next gate** is a human playtest. Check thumb reach, landscape notches, six-companion fights, the time to the first rite, offline launch and the first online return on an installed iPhone. WebKit installation returned HTTP 403. All screen sizes here are Chromium simulations. No push, PR, merge or new Pages release. Keep Phases 13–15 on the roadmap until approval.

## 12E · phase12e-01 · Mossgate

The playtest branch is `ronin/monsterborn-playtest-fixes`. The starting point was `d031772`. The game and worker at `91891e3` use the existing assets, save keys and version 2 format. The playtest build was approved for release on GitHub Pages as `phase12e-01`.

| Request | Implementation | Browser check |
| --- | --- | --- |
| Walls | `5de10e5` | Built the Palisade at the totem. Checked all 52 pieces, four gate gaps, eight directions for five actor types, blocked-position recovery and gate entry for Aldric, an archer and a knight. |
| Humans | `3f78b89` | Confirmed hostile attacks, civilian flight to the watch, caravan loot, both iron prices and stronger forces at high notoriety. |
| Crusade | `4b59a1e` | Checked rotating retreats, the village leash, boss naming exclusions, a required raid and surrender with six surviving knights. |
| Raids | `c0fb7c1` | Matched red pixels on both maps to the wave. All eight attackers entered the village. A separate roadside novice did not count. |
| Map | `dfbb5cb` | Walked to all active world-map objectives from Wolf trouble to the Spider Queen. The longest remaining gap was 40 pixels. Isolated path tests suppressed incidental combat. The opening cave and glade still use local movement. |
| Trials | `9342e8a` | Verified Gobb’s introduction, automatic Hobgoblin tracking, saved unlocks and the two Warlord routes. The existing Ranger alternative to Chief of nothing also unlocks Evolution. |
| Interface | `e7cbc6c` | Measured control, player, minimap and card clearance at 390×844, 844×390, 768×1024 and 1280×800. Opened quest details, changed meat progress and checked the ready badge. |
| Controls | `7555928` | Exercised E, enemy selection in front of an NPC, the totem crown, harvesting, animal pairs and a crowded movement of 84.375 pixels in 0.45 seconds. |
| Campaign | `91891e3` | Fixed negative dash and windup timers that prevented further swings. Restored flanking when a companion is behind Gob. Repeated trial toasts replace the previous progress message. |

**Campaign** · `tests/nation.py` starts at New Game. The test controls the clock, seeds randomness and reads positions to select taps. All interactions use the interface. It follows Pip, rescues Fern, hunts wolves, names Mossgate, builds the Hut, chooses Shaman, reloads, gives the goblins jobs, allies with the North Pack, raids the caravan, fights adventurers, builds both defences and continues west and south. In the level-13 run the first wave fell from 9 to 0. The crusade fell from 14 to 3 before surrender cleared the counter. Two companions went down, Gob reached 154 of 210 HP and notoriety rose from 60 to 92. The player reached **Mossgate is a nation** and chose Keep playing. The level after victory includes boss and quest XP. A second level-13 run on the packaged game confirmed the saved victory after closing and reloading. Notoriety reached 100 on that run.

**Compatibility** · Past saves retain form and campaign progress. Old human reputation and infamy inform the initial notoriety score. A previous human pact cannot skip a future required defence. The eight historical worker upgrades passed. The reconnect test exercised a cached 3838071 installation, d031772 and the new worker, including a failed save, retry, single reload and offline resume. A separate test served the unchanged game files without the clock harness and verified campaign and field saves offline.

**Performance and limits** · The two 40-actor journey samples measured 1.7 ms median and 3.1–5.5 ms p95 for the scripted frame call in headless Chromium. These figures exclude display presentation. Physical phones, Safari and the public host remain unverified. The next check is a hands-on campaign, especially timing the dodge and using the attack and map controls with one thumb.

## 12F · Monsterborn: Fang to Crown

The release follows 44ef5bd and uses cache version `phase12f-01`. The manifest, title screen, tab, game catalog and ending use the new name. The Greenmire region, manifest identity, game path and save keys stay unchanged.

- **New game to free roam** · The seeded `nation.py` run uses game controls to recruit Fern, hunt, tap trees for wood, name Mossgate, become a Shaman, negotiate the three monster alliances, defend the village and defeat Aldric. It checks the title at both ends and reloads the finished save. The four road kills and victory in Hold the line are required. Diplomacy with Ssarak and Grumhak is still available.
- **Alternative encounters** · `feedback.py` cases 9–13 check all three factions, dialogue key repeats, eating at full health, all seven human types, crowded captions, Ssarak’s duel, Ground Slam against the first raid, travel recovery and gathering. The duel adjustment leaves the recruited chief’s attack unchanged. Only the first raid gets the extra 90 HP and spacing.
- **Compatibility** · `updates.py` exercises an upgrade from phase11-03 through phase12e-01, interrupted saving, retry and offline play. `playtest.py` also checks eight older releases, the desktop and touch opening, and tap-only tree and rock harvesting.

## Reproduce the checks

From the game directory with Python Playwright, Chromium on PATH and full Git history including the 12E checkpoint, run each script below. CAPTURES sets the destination. Instrumentation is confined to the local test server. The update tests serve the original documents. The route driver uses read-only queries for navigation and a controlled clock. Later encounters use prepared scenarios and real browser inputs.

```sh
export CAPTURES=/tmp/monsterborn-captures
for suite in feedback nation playtest field updates demo adventure journey
do
  python3 -u "tests/$suite.py" || exit 1
done
```

For a local build, serve the parent directory on loopback and visit `/monsterborn/`. The existing `?dev=1` title offers an independent level-eight field save. A different origin has its own local storage. Keep previews separate from production. The first Phase 11 page lacks an update listener. A future approved rollout must include a first-visit check from a previously cached installation, followed by public verification.

# Greed & Graves · public beta 19.0

[Play on GitHub Pages](https://jktaruc.github.io/offline-games/greed-and-graves-19/) · [Download the itch.io build](greed-and-graves-19-itch.zip) · [Changes](CHANGELOG.md) · [QA and performance](QA.md) · [Credits and licences](CREDITS.md)

Build a dungeon around a purple core. Watch adventurers scout the corridors, disarm traps and reach for treasure. If the last raider falls or flees before the core breaks, you win.

![A Dragon breathes fire across the party in Elite Encounters](evidence/desktop.png)

## Your first invasion

1. Choose **Start tutorial**. If you have played before, choose **Play · Choose mode → Guided practice**. Your current dungeon stays safe.
2. Open **Expedition** and look for the Rogue with the disarm kit. Choose **Prepare dungeon**. Tap the gold gap to connect IN to CORE.
3. Select the suggested Orc and tap the marked bend. Credits pay for pieces. Capacity limits the guards you can deploy in Campaign. Put spikes on the approach to draw out the Rogue's kit.
4. Offer **Common Equipment** before the Orc. You earn credits from eligible threats farther along the route, but the raiders hit harder. **Contracts** lists each payout. Plain gold is bait.
5. Choose **Invade**. Check **Battle report** for trap damage and disarms. Choose **Edit dungeon** and place the second plate. The **Campaign** button takes you to your saved run or the opening briefing.
6. In Campaign, **Prepare Next Wave** opens the next briefing after a win. Every third wave closes a chapter. A breach lets you retry against the same party. Use the six saved lessons under **Modes → Tutorial** for more practice.

| On a phone | On a computer |
|---|---|
| Tap a piece, then a floor to place. Drag with a piece selected to move the view. | Click to place. Right-drag or hold Space to pan. |
| Drag with Carve, Room or Wall to build. Select Pan or use two fingers to navigate while building. | Use C for Carve, R for Room, W for Wall, P for Pan. |
| Pinch or use + and −. Tap the percentage to fit. | Scroll to zoom. Press 0 to fit and Ctrl/⌘ + Z to undo. |
| Tap the book beside a selection for details. | Use arrows and Enter with the map focused. |

![Tutorial on a phone-sized viewport](evidence/practice.png) ![Combat on a phone-sized viewport](evidence/mobile.png)

## What carries over

* All 13 species, four adventurer classes and their traits, traps, terrain, rewards, orders and placement rules carry forward. Campaign retains 15 waves, five chapters, training, renown and its existing economy. Classic, Daily, Roguelite, Endless and Sandbox are available under Play.
* This is a sibling of [Phase 18](../greed-and-graves-18/README.md) at revision `00cd8dab41ef6319d899b66d80c1372d09b5b8cc`. Phase 19 uses `ronin.greeds-19.` keys. Open it in the same browser profile and origin to copy prior saves once. The latest available campaign takes priority. Existing Phase 18 keys stay intact. A new host, including itch.io, has separate storage.
* A refresh during an invasion returns to the saved layout before combat. Finished ranked battles save the resulting checkpoint. Active animations and partial progress in temporary practice do not resume. **Modes → Share a dungeon** exports a GG2 layout for Classic, without account or campaign progress.
* Sound starts off for new players. Enable it with the speaker or in Settings. Music, ambience and effects have independent levels. A browser can require another tap after a reload. Low targets 30 draws per second. Medium and High target 60 where practical. Reduced motion follows the system default until preferences are saved.

## Distribution and offline play

The standalone game is **index.html**. Art, fonts, engine and score are embedded. The first successful visit over HTTPS or localhost installs a scoped service worker for the game on top-level pages. Give it time to finish before going offline. The report and CSV files are separate. Embedded players rely on the host, and local file storage varies by browser.

Run `sh package.sh` here to regenerate the release ZIP with index.html at its root. For itch.io, select HTML, upload the ZIP as playable in browser, enable mobile and fullscreen, and use a resizable frame. The package also includes the balance page and its data, credits and changelog.

## Developer access

* [Combat Showcase](https://jktaruc.github.io/offline-games/greed-and-graves-19/?dev=showcase) loops 17 seeded live encounters. Select a single fight or change speed, pause, restart and exit. It uses temporary storage.
* [Animation Lab](https://jktaruc.github.io/offline-games/greed-and-graves-19/?dev=lab) enables **Play → Classic → Modes → Animation Lab**. The regular interface omits that button.
* [Interactive balance report](balance.html) · [Campaign tables](MEASUREMENTS.md) · [Corridor results](results.csv). The historical labels on the 17C to 18 report are intentional. Phase 19 reproduced the Phase 18 data byte for byte.
* [Release verification and limitations](QA.md) lists the commands, tests, timing method and gaps in coverage.

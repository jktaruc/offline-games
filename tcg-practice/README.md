# Ronin Lab · Black Luffy practice

This solo practice preview includes one Elbaph Luffy preset with OP17-079 as Leader and 50 main-deck cards. Both seats start with that list. The cyan and orange frames distinguish the two seats. Every supported card is black. The public build contains original illustrations and a local file picker. The PDF and its images are excluded.

## Your own card images

1. Save the original six-page Elbaph Luffy PDF in Files. Use On My iPad for a device-local copy.
2. In Safari open [Card artwork](https://jktaruc.github.io/offline-games/tcg-practice/#artwork) or tap Settings → Card artwork. To use the images only until reload, uncheck **Remember artwork in this browser**.
3. Tap **Choose PDF** and select the file. The game matches 20 distinct JPEGs by their SHA-256 checksums. A renamed file works. A reprinted, recompressed or incomplete PDF may fail the check.
4. On Match Setup, tap **View deck** after importing. In Deck Builder, **Deck** shows one stack per ID and the separate Leader. Tap a stack for details, +/− and a full-size view. **Cards** opens the searchable editor. Both seats use the same print for each ID.

The game reads the selected file locally. It never uploads the PDF or images and never runs PDF content. It stores just the matched images in a separate IndexedDB record when you choose to remember them. The offline cache contains only public game files. Site data belongs to this browser profile on the jktaruc.github.io origin and is accessible to other scripts on that origin. It is not encrypted by the game. Use the session option on a shared device. Safari can evict site data, especially in private browsing. Keep your PDF to restore the images.

Use **Card artwork → Remove local artwork** to return to the default illustrations without clearing your decks or match. Reload other open tabs to clear their displayed images.

## Play

Open [Black Luffy practice](https://jktaruc.github.io/offline-games/tcg-practice/) and tap Start Match. It installs a cache for this directory on localhost or HTTPS. There is no application server, login, AI endpoint or network dependency during play. Local files, private browsing and preview viewers may restrict scripts or storage. The file and a hosted copy have separate storage.

Choose an AI style and the first player. Keep or redraw once. Tap a hand card to inspect or play it. Tap a field card to attack or give DON!! The large number below a Character is its current power. The circle shows current cost on the field and printed cost in hand. The meter shows available DON!! out of the number already taken from the DON!! deck. The bolt on a card counts attached DON!!

When defending, choose a Blocker or pass. Select each Counter in hand, then tap its recipient. Pass to resolve the battle. An effect dialog can be closed to inspect the board. Tap Choose to return to that decision. Saves include unfinished effects, the two deck snapshots and the selected AI style.

Deck Builder opens a copy of the preset. Use a unique name, change quantities, then save. The player and AI can use any saved deck independently. Import or export one quantity and ID per line with one Leader and 50 main-deck cards. Each seat gets ten DON!! separately. A rejected import leaves the working list intact.

## Sources and limits

- The provided English Comprehensive Rules v1.2.2 cover costs and zones, deck construction, opening, turns, battle, effects, loss conditions and keywords. See sections 1–10. The supplied Official Rule Manual v1.11 and play sheet informed the interface. The October 17, 2025 Tournament Rules Manual describes event procedures.
- Card numbers, names, quantities, printed statistics and effect interpretations come from the six pages of oplaytcg-proxies-elbaph-luffy.pdf. The catalog contains OP17-079, 16 distinct Character IDs and three Event IDs. Each card in the supplied preset has logic in the engine.
- The only available format is a closed practice pool. It enforces Leader identity, matching colours, exact size, four copies per card number and supported IDs. It makes no claim about current English release eligibility, restrictions, errata or tournament legality.
- Official English card-list and card-specific Q&A verification is pending. In particular, the engine lets Loki choose a group with total current cost at most four, treats Zoro as an optional replacement per removed Character and counts Ground Death itself in trash at Counter resolution. These interpretations need card-specific confirmation.
- A red aggro preset, its supported card entries and the selected format’s dated restrictions are still outstanding.

## Architecture

The deterministic rules module takes a catalog and format. Use start(seed, first, decks) for a fresh match and decision(state, seat) for a detached view of public information and that seat’s private choices. Field zero is the Leader. Deck and Life index zero are the top. The policy receives only a decision, public catalog and style. Usopp and Saul expose only their authorized look to the acting seat. No future draws, hidden Life, opposing hand, list snapshots or shuffle seed are sent to the policy. Submit moves through step, which rechecks the legal action set. Local save data itself is accessible to the browser owner.

Run from the repository root with Node and the Playwright setup documented in tests/mobile-touch.cjs.

```sh
node tests/op-tcg.mjs
node tests/elbaph.mjs
python3 tools/check-mobile-touch-coverage.py
python3 tools/sync-mobile-touch.py --check
RONIN_URL=http://localhost:8770 node tests/mobile-touch.cjs
RONIN_URL=http://localhost:8770 node tests/elbaph-touch.cjs
RONIN_URL=http://localhost:8770 ART_PDF=/path/outside/repository/Elbaph-Luffy.pdf node tests/elbaph-artwork.cjs
```

The browser tests expect the repository served over localhost. Without ART_PDF, the artwork test covers the default gallery and invalid file handling. Set CAPTURE to a private directory outside the repository for screenshots. The modular browser build uses native ES modules and the shared input runtime embedded by tools/sync-mobile-touch.py. The standalone build bundles app.mjs for ios15 and safari15 and embeds the stylesheet and four local WebP files.

## Local validation

- 240 Elbaph simulated games cover both starting seats, edited decks, mirrors, all three policies, card and DON!! accounting and hidden-information checks. Another 240 games use synthetic rules fixtures. Targeted tests include the 11/12 Blocker boundary, resting, protection and private ordering, search, replay, Counter timing, Life Trigger and deck snapshots.
- Chromium touch emulation covers the editor, independent assignments, an invalid import, iframe, opening redraw, two-finger interruption, tablet rotation, offline reload during a choice and a complete match. Screens include 1024×768, 1024×650 and 768×1024.
- The artwork test with a local PDF imports while offline, decodes all 20 images, checks the stack layout at phone and tablet sizes, adjusts quantities, zooms, restores a saved match, removes remembered images and tests session-only use and unavailable storage.
- WebKitGTK desktop automation covers both tablet orientations, text editing, scrolling, a saved custom mirror, an attack, shutdown of the local static server, reopening offline and completion. The standalone HTML was also opened and reloaded locally in WebKitGTK.
- Targets iPad mini 4; physical-device testing pending. Desktop WebKit and emulated Chromium cannot verify Safari 15.8.x device performance, the software keyboard, home-screen installation or persistence after storage eviction.

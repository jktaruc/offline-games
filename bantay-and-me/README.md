# Bantay & Me
Little paws. Big adventures. A Ronin Lab companion adventure for browsers.

This branch builds the [isolated scent preview](SCENT_PREVIEW.md). The static release in this directory stays at the reference build. Serve `../bantay-and-me-scent/` for the playable changes.

From this folder with Node 22.12+ run `npm ci`, `npm run dev`. Use `npm test`, `npm run build`, then `npm run e2e` before release. Keep the repository layout for the shared input runtime. Art is checked in so rebuilding the game doesn't need Python imaging tools.

See [design](GAME_DESIGN.md), [architecture](ARCHITECTURE.md), [milestones](ROADMAP.md), [test report](TEST_REPORT.md) and [limitations](KNOWN_ISSUES.md).

## Yard controls

Choose the four-corners button beside the journal to enter or leave fullscreen. Use the stick or WASD / arrows. Tap the lane to walk. Use the illustrated buttons or C to call, E to pet and F for fetch. X asks Bantay to sit. Escape opens the pause menu. The book holds shared moments.

Use CHROME to select a Chromium executable for Playwright (default /usr/bin/chromium). Regenerate original art with Python 3 and Pillow from this directory using `python art/actors.py`, `python art/icons.py` and `python art/yard.py`. Generated assets live in public/. Vite bundles the release into dist/ and the build copies that into the sibling preview folder for static Pages hosting, then inlines the canonical input runtime.

## The Missing Slipper

Start by meeting Ate Mila to the left of home. After the slipper sniff, pause or use Sniff (R) to watch Bantay check the breeze. Walk in either direction. Guide me walks to his current lead only when tapped. Turn off Show mystery hints in Pause to hide the assist. Use Talk or Space near a neighbour. Try the smoke or the paw prints first. Your journal keeps the evidence. You can ignore the case and walk together at any point. After returning the slipper, open Pause for High five.

To try the offline version, serve the **built game folder** on localhost or HTTPS. The development server intentionally skips the worker. Wait for the initial cache to finish before going offline. Saves stay on this browser and origin. An update button saves the game and applies a waiting build. Clearing site data removes local saves.

Run `python art/street.py` for the extended art after the actors. Use a recent Pillow with the scalable built-in font. The build needs Python 3 for the repository sync step. No backend, account, analytics, external assets or paid services.

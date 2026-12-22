# Bantay & Me
Little paws. Big adventures. A Ronin Lab companion adventure for browsers.

From this folder with Node 22.12+ run `npm ci`, `npm run dev`. Use `npm test`, `npm run build`, then `npm run e2e` before release. Keep the repository layout for the shared input runtime. Art is checked in so rebuilding the game doesn't need Python imaging tools.

See [design](GAME_DESIGN.md), [architecture](ARCHITECTURE.md), [milestones](ROADMAP.md), [test report](TEST_REPORT.md) and [limitations](KNOWN_ISSUES.md).

## Yard controls

Use the stick or WASD / arrows. Tap the lane to walk. Use the illustrated buttons or C to call, E to pet and F for fetch. X asks Bantay to sit. Escape opens the pause menu. The book holds shared moments.

Use CHROME to select a Chromium executable for Playwright (default /usr/bin/chromium). Regenerate original art with Python 3 and Pillow from this directory using `python art/actors.py`, `python art/icons.py` and `python art/yard.py`. Generated assets live in public/. Vite bundles the release into dist/ and the build copies that into the game folder for static Pages hosting, then inlines the canonical input runtime.

# Run, Baboy, Run! · Fiesta Physics v0.2 candidate

Survive for a minute as a piglet at a barrio fiesta. Drag to run or use arrows/WASD. Tap Dash or press Space to burst past a reach. Once caught, tap Wiggle, press Space repeatedly or reverse direction. Mud builds slip, but increases stopping distance. Escape pauses and resumes.

## Local build

From this folder, install with `npm ci`, then run `npm run build`. The committed HTML, CSS, fiesta.js, manifest, sw.js and assets directory are the static site. Serve over HTTPS or localhost. No runtime CDN or remote assets. The original game.js and three.min.js are retained for reference and excluded from the new worker. The Canvas renderer shares the simulation and requires WebAssembly.

The entry point is src/main.js. Simulation and contact rules live in round.js, pursuit.js and physics.js. See actors.js and gait.js for skin pose and IK, barrio.js, render.js, canvas.js and effects.js for visuals, input.js for shared Ronin bindings, records.js for the legacy save key and audio.js for local playback. The build hashes the published files and worker template. Run `python tools/sync-mobile-touch.py` in the repository root before building, then check with `python tools/sync-mobile-touch.py --check`.

## Reproducing the checks

- Run `npm test` and `node tests/stress.js` here.
- Serve the directory containing the repository at 127.0.0.1 port 3100 with the checkout named offline-games. Alternatively set GAME_URL to the local game directory including its trailing slash.
- Use Python Playwright with CHROMIUM pointing to the Chromium executable and EVIDENCE pointing to a writable folder. Run `python tests/browser.py`, then repeat with `--webgl`. Run `python tests/profile.py` for the staged four-doll render load. `python tests/worker.py` starts an isolated server and reads the original game from Git commit 0eec840.
- See REVIEW.md for the baseline, results and outstanding limitations. Release requires another review of phone performance and motion.

## Asset sources

- Original character surfaces, rigs, colours and poses were authored for this game. GLBs are generated locally in Y-up coordinates. With NumPy, SciPy, scikit-image 0.26.0 and fast-simplification 0.2.0 or compatible installed, run `python scripts/pig.py`, `python scripts/people.py` and `python scripts/people.py --low`. The committed GLBs allow normal builds without Python. scripts/inspect.js is a standalone Three.js turntable entry point. Bundle it as an ES module in this folder and serve from an HTML body here. The default asset is biik. Append ?runner0 through ?runner3 to inspect contestants.
- The arena and software renderer adapt the existing Ronin Lab prototype. Palms, furniture, sign art, icon and UI additions are original. The two MP3 effects are original Sound generations of a mud splash and outdoor crowd, downmixed to mono. No music.
- The local Lilita One and Fredoka WOFF2 files come from the repository’s claw-kingdom assets. See licenses/ for SIL OFL, Three.js MIT and Rapier Apache 2.0 notices.

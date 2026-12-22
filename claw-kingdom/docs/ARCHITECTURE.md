# Claw Kingdom 0.1.4

## Working locally

Use Node 22.12+ and Python 3. From claw-kingdom run npm ci then npm run dev. Open /offline-games/claw-kingdom/play.html for development. Append ?lab for live colliders, contact and grip readouts, repeatable single-toy drops, model rotation and PNG capture. Keep diagnostics out of distributed builds. The gallery uses a common orthographic scale. The lab uses the current browser profile so use an isolated test origin.

- npm test runs the headless Rapier and save scenarios. The raw matrix goes to captures/physics.json.
- With Node 24, run `node scripts/trials.mjs` to write the 324-case comparison to `captures/trials.json`. This uses a 36 cm rear step to preserve comparisons. Run `node scripts/angles.mjs` for the production pile, sideways and Turn scenarios and `node scripts/push.mjs` for paired flank approaches. See `captures/angles.json` and `captures/push.json` and the [playtest report](PLAYTEST_REPORT.md).
- npm run build performs strict typechecking, Vite bundling and the Pages packaging step. Commit source plus index.html, sw.js, assets and art. The working Vite build directory alone is not a release.
- npm run browser serves only the packaged game and local test fixtures. Set CHROMIUM to the Chromium executable if needed. WEBKIT=1 adds Playwright WebKit or use WEBKIT with a compatible executable path. Check captures and run python ../tools/sync-mobile-touch.py --only claw-kingdom --check.
- For manual offline tests use node scripts/serve.mjs and http://127.0.0.1:4173/offline-games/claw-kingdom/. The test server substitutes a test-only cache prefix to exercise worker upgrades.
- GitHub Pages serves main from / with .nojekyll. Release by a tested fast-forward respecting branch protections. No workflow change. Confirm the Pages build for the published SHA, open the game path with a fresh cache and recheck offline. No catalog edit is needed for a direct preview.

## Startup and rendering failures

The playfield starts inert and visually hidden. Its CSS dimensions remain measurable for Three.js. Only a successful first frame with a live context enables input and publishes the machine state. Renderer construction errors, other startup failures and loss of a running WebGL context have separate messages. Try again reloads the page, preserving the IndexedDB profile and abandoning any unsettled attempt. An optional service worker registration failure leaves the rendered cabinet playable. Rapier compatibility 0.21.0 uses the updated WASM loader internally.

## Boundaries

src/machine.ts owns bodies, finger endpoints, states and chute detection. src/prizes.ts provides the layout and individual physics specifications. src/view.ts synchronises Three transforms, draws one shared GLB and positions the camera. src/cabinet.ts batches static hardware by material. The simulated deck and mobile controls use accessible HTML. src/input.ts binds the repository pointer adapter. src/main.ts connects the loop, modal UI, sound, saves and updates. No backend, analytics, runtime CDN or payment mechanism.

Rendering caps device pixel ratio at 1.65, falls back in steps under sustained slow attempts, and bounds the widescreen canvas. A sleeping cabinet stops drawing until the next interaction. Hidden pages pause and keep the attempt in memory. Static parts share materials. Plush models share one fleece shader, one geometry per design and contact-shadow resources. No real-time shadow maps. Physics and rendering share coordinates but run at different rates.

## Persistence and updates

IndexedDB ronin.claw-kingdom uses database version 1 with a profile store. Save payload v2 reads v1 lists, aggregates duplicates and validates IDs and balances. A missing or unreadable main shape can fall back to a mirrored record. A newer version is never overwritten. Settings have their own record. A storage failure permits a session-only game. The writer checks the primary record inside the write transaction. A stale tab refuses to replace a changed record. Reload that tab to continue with the newer data. There is no merge.

Charge once at first chute delivery, or at COMPLETE for a normal miss. Automatic recovery with no prize leaves the balance intact. Each later delivery during that cycle commits the additional prize without charging again. Save balance, counts and settings together. Before settlement a reload abandons the attempt at no cost. After a commit, a reload restores rewards and restocks the physical bed. No replay of a partially completed attempt. Free Play keeps discoveries for this preview. The last spent token switches to Free Play.

scripts/package.mjs hashes the published files and worker template, injects Ronin input via the repository sync tool and produces one revision-specific cache. The worker preloads the complete local list, serves its matching shell and immutable files together, and leaves unrelated URLs alone. Cache-first navigation keeps old HTML and JS paired during an update. The browser checks sw.js at registration. Offer activation only between attempts, write IndexedDB, request skipWaiting, then reload once on controllerchange. Never erase another game's cache or saves.

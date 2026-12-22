# Runtime plan
The fetched main baseline b3f6950 includes a static Pages tree with .nojekyll. Sunny Isle's self-contained cache, Monsterborn's recorded journeys and the shared input v2 binder inform this build. Pandesal bundles its own joystick. Use the maintained shared module and its sync script. Avoid Sunny Isle's automatic skipWaiting for story updates.

Use strict TS, Vite relative output and Phaser 3. Keep navigation, autonomous decisions and progression independent of rendering. A small walk grid and shared obstacles serve both actors. Sort art by foot height. Pack frames offline. Keep menu and assistive text in native DOM outside protected controls. Limit expensive route searches to target changes and retries.

Budget under 2 MiB initial transfer, 60 FPS target and 30 FPS floor on hardware, no accumulating display objects. Measure frame intervals separately from actual phone tests. Use Vitest for deterministic behaviour and Playwright against the real static build. Check touch, blur, obstacles, repeat sessions, offline reloads and upgrades. Reserve ronin.bantay.* for saves, ronin-bantay- for caches and ./ for worker scope.

## Companion yard
Navigation uses continuous feet on rectangle footprints with a visibility graph through expanded corners. This keeps small diagonal paths smooth. The test yard uses one flattened background and depth-sorted props. Actor sheets use 8 columns × 4 rows per pose. The canvas holds the art grid, scaled with nearest-neighbour rendering. Query ?inspect adds read-only pose, camera and position diagnostics to #game for Playwright. Tests drive real page input.

## Street
Two 512 px side tiles meet the original 704 px yard at shared pavement height. Navigation spans all three. Only the compact home obstacles need separate occlusion planes. Shop, cart, tricycle and porch stay behind the walking line. The native dialogue panel pauses character updates and keeps menu text zoomable. The neighbour lookup and audio score live outside the Phaser scene.

## Investigation
Mystery holds the stage and two order-independent observations. Story supplies dialogue choices. Investigation draws the source object and patterned scent particles, updates the journal and offers an optional assisted walk. Scent strength falls with age, distance and competing smells. The current case uses smoke and a familiar scent. The player can interrupt movement or a search with no loss of evidence.

## Local data and release

The frontend runs in a Phaser 3 Canvas scene with DOM controls above it. Production source lives under client/ and src/. The public root is the game directory. All entry points and fetches use relative paths. The final build runs worker-build.mjs after the inline mobile adapter so both affect the cache revision.

- ronin.bantay.adventure stores schema v2, last positions, case, recorded experiences and destinations. Clues and step determine possession of the slipper and access to High five. No other inventory or home items exist in this slice. The v1 migration supplies a destination list.
- A validated previous value is retained at ronin.bantay.adventure.backup. Visibility changes, page exit, case changes and periodic checkpoints save locally. Invalid position or story data triggers backup recovery. A future version is protected from overwrite.
- ronin.bantay.settings holds text size, tap mode, hints and volume separately.
- The worker covers only this folder, precaches the local release, prefers the network for HTML and reads known assets from its versioned cache. Activation removes only old ronin-bantay- caches. A waiting worker is activated on request after a successful save. Only the requesting page reloads on controller change.

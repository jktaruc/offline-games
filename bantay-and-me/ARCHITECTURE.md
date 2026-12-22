# Runtime plan
The fetched main baseline b3f6950 includes a static Pages tree with .nojekyll. Sunny Isle's self-contained cache, Monsterborn's recorded journeys and the shared input v2 binder inform this build. Pandesal bundles its own joystick. Use the maintained shared module and its sync script. Avoid Sunny Isle's automatic skipWaiting for story updates.

Use strict TS, Vite relative output and Phaser 3. Keep navigation, autonomous decisions and progression independent of rendering. A small walk grid and shared obstacles serve both actors. Sort art by foot height. Pack frames offline. Keep menu and assistive text in native DOM outside protected controls. Limit expensive route searches to target changes and retries.

Budget under 2 MiB initial transfer, 60 FPS target and 30 FPS floor on hardware, no accumulating display objects. Measure frame intervals separately from actual phone tests. Use Vitest for deterministic behaviour and Playwright against the real static build. Check touch, blur, obstacles, repeat sessions, offline reloads and upgrades. Reserve ronin.bantay.* for saves, ronin-bantay- for caches and ./ for worker scope.

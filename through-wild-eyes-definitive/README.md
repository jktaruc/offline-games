# Through Wild Eyes · Definitive Edition

## Sources and baseline

Built from main f82fb2d, with the comparison on beta-polish b2c639c and River to the City as references. V3 already integrates the Powerhouse corridor, seven movement controllers, senses, flock AI, species stories, two multi-generation campaigns and ten modes. Its real branch contacts and mapped city would be expensive to reproduce in the three-species V2 engine. Keep V3's simulation and shared park. Codex and its beta supply a clearer silhouette, painted UVs, better thumb controls and a social Free Roam reference. They use a different map and incompatible journal format. Keep their journals separate. Use V3's schema 5 importer and a new save key.

## Matched Low comparison

[Four dusk captures](qa/dusk.jpg) from sequential Chromium SwiftShader runs using a fresh touch profile at 1024 × 768, device scale 1. Each animal starts in Free Roam, hanging at dusk in third person. The two map engines have different roosts and camera offsets. V3 and Definitive share the same branch and 20:26 start. Times are medians of 15 animation frame intervals after six warmups.

| Edition | Drawing buffer | Interval | Draw calls | Triangles |
| --- | --- | --- | --- | --- |
| Codex public | 559 × 419 | 117 ms | — | — |
| Codex beta | 559 × 419 | 117 ms | — | — |
| V3 | 870 × 652 | 883 ms | 69 | 205,385 |
| Definitive | 512 × 384 | 350 ms | 32 | 184,885 |

Low deliberately draws fewer pixels and distant details. These are short software-rendered startup samples. They cannot predict sustained tablet performance. The public and beta builds do not expose the renderer counters. The painted cockatoo and duck keep the beta feather and bill detail on the player, with V3 animation states and simpler rigs retained for flocks. The other four species retain V3's wildlife rigs.

## Validation

Serve the repository root on localhost port 8770. With Playwright and Chromium available, use the following commands from the root. Set `CHROME_BINARY` if Chromium is outside /usr/bin. Captures default to ../shots or use `SHOTS`.

```sh
node tests/definitive-compare.cjs public beta v3 definitive
node tests/through-wild-eyes-definitive/saves.mjs
node tests/through-wild-eyes-definitive/run.cjs
node tests/through-wild-eyes-definitive/tour.cjs
node tests/through-wild-eyes-definitive/film.cjs
node tests/through-wild-eyes-definitive/offline.cjs
python3 tools/check-mobile-touch-coverage.py
python3 tools/sync-mobile-touch.py --check
RONIN_URL=http://localhost:8770 node tests/mobile-touch.cjs
```

Chromium exercises two touch contacts, pinch, interruption, both orientations, an embedded fallback, camera changes, mode entry across all species, companions, collisions, swimming, takeoff and a full guided River of blossom run. The assisted route used real action events and accelerated simulation, finishing in 4.3 game minutes with pollen transferred and the animal hanging at home. Mode-entry coverage does not mean every campaign was played to completion. Offline coverage includes both render paths, a saved preference and isolation from the three older journals.

Desktop WebKitGTK 2.52.6 on Low exercised synthetic pointer contacts, rotation from 1024 × 768 to 768 × 1024, a scrolling menu, an assisted return in 4.3 simulated minutes, and a warm offline tour reload with a saved preference. The Chromium tour checks exercise all seven day or night cycles with accelerated physics, omitting repeated sky renders in the seven full runs. They also check real on-screen playback buttons, rotation and exact camera and save restoration after replay. No physical iOS, Android, installed PWA or itch.io tests.

## Data and credits

Park assets, licences and wildlife research follow the [V3 documentation](../through-wild-eyes-v3/README.md). The riverfront uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL, including museum way 907626857 and parts 1415865381–1415865383. See js/riverfront-data.js for source ways. Local projection from 150.995 E, 33.81 S uses 111320 cos(33.81°) m/degree east and 110950 south. Heights, plantings and skyline are approximate.

After edits run python3 tools/sync-mobile-touch.py then python3 tools/twe/definitive.py from the root. The latter stamps only this edition.

## Playing

Choose **River of blossom** for a dusk trip to Powerhouse Parramatta. Hold Let go, then Flap to climb. Release to glide. Sniff reveals blossom and Vision changes the way the sky and foliage appear. Follow the gold bearing. When Hang appears, catch the branch, then feed. Visit a second gum to transfer pollen. Follow the bends, climb to see the white truss, then return to the camp. There is no countdown. Guide steers in flight until you move the stick. Takeoff, sniffing, gripping and feeding stay in your hands. The story uses a faster cruise and climb to fit a round trip into one short session.

[Watch a flying-fox at dusk](./?mode=tour&species=flyingfox&autostart=1) or choose **Guided Tour · Autopilot** on the opening screen and then an animal. Watch a compressed day or night unfold over about 2½ minutes. The same option in Menu starts a tour with the current animal. The controls fade as you watch. Tap the view to bring them back or hide them. Select **Notes on** to turn the wildlife subtitles off. Your preference stays on this device. Use Pause, ½×, 1× or 2×. After ten seconds, **↶ 10 s** replays the animal and its camera while the rest of the world waits. **Return** skips the rest of the replay. **Take control** suspends the tour clock and clears the replay history. Use **Resume tour** to continue or **End tour** to explore freely.

Choose Free Roam and any animal on the opening screen to explore freely. Call as a cockatoo or flying-fox to fly and roost with two companions. Part sends them away. Optional goals and relaxed needs are separate switches in Menu. Menu also holds the species stories, Life Story for cockatoos and flying-foxes, Survival, Wildlife Career, Daily Challenge, Discovery, Sandbox, Scenic Journey and Flight Lab for flyers. Try pouncing from a kookaburra perch, probing the wet ground as an ibis, crossing branches as a possum, basking on the dragon's bank or dabbling as a duck.

Drag to steer, drag the view to look, pinch the view to zoom. Cam cycles third person, eyes, cinematic and aerial. Left-handed layout, steering and look sensitivity, reduced motion and text size are in Menu. Keyboard uses WASD or arrows, Space for the main action, E to land or feed, Q for the alternate action, F for senses, G for vision, C for camera and O for guidance.

## Compatibility

The shared Three.js r187 renderer needs WebGL 2. WebGL 1 and no-GL browsers can use **2D map → Play the 2D river route**. That fallback covers the outbound river navigation only. On touch devices with unknown memory the default is Low. The existing tree instances, impostors and wildlife update distances are retained. Low starts with a pixel budget, fewer camp instances, shorter high-detail range and no shadow maps. Water uses the sky and perturbed normals rather than a second scene render.

Wait for **Saved for offline play** before disconnecting. A worker update waits for open tabs to close. Progress and the last settled location are stored locally. An unfinished story restarts when selected again. To bring over V3 progress use its Export save, then Import save in this edition. This replaces this edition's progress. V2 journals cannot be imported.

The production target is iOS 15 / Safari 15. This is a static module tree, with no runtime CDN or bundling step. The shared park engine ships its own downlevelled Three.js bundle. Targets iPad mini 4; physical-device testing pending.

## Possible city extension

An outdoor flight from Powerhouse to Parramatta Square and the Westfield roofline looks feasible. Approximate centres project about 915 m and 875 m from the flight boundary’s centre, within the current 1100 m radius. Verify footprints against a fresh map extract before building. The river extension stops at z = 445 m and the park dataset has very few paths and no building footprints in the target area. A continuous flight would need terrain at the eastern seam, roof and wall contacts, a wider minimap and an urban backdrop. Test the boundary at tower corners.

Keep street blocks in separate distance-culled groups. Start with a square, station and roofline visible from the air. Measure peak memory, frame time and warm offline size on the target tablet before adding street-level detail. The current builds do not include this extension.

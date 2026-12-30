# Through Wild Eyes · Definitive Edition

## Sources and baseline

Built from main f82fb2d, with the comparison on beta-polish b2c639c and River to the City as references. V3 already integrates the Powerhouse corridor, seven movement controllers, senses, flock AI, species stories, two multi-generation campaigns and ten modes. Its real branch contacts and mapped city would be expensive to reproduce in the three-species V2 engine. Keep V3's simulation and shared park. Codex and its beta supply a clearer silhouette, painted UVs, better thumb controls and a social Free Roam reference. They use a different map and incompatible journal format. Keep their journals separate. Use V3's schema 5 importer and a new save key.

Run a local HTTP server on localhost:8770 from the repository root. Run node tests/definitive-compare.cjs public beta v3 definitive to capture each opening. Chromium software WebGL, touch, 1024 × 768 at 1x, Low, fresh Free Roam, grey-headed flying-fox hanging at dusk, third person. Default colony positions and camera offsets differ. Median of 15 animation intervals after six warmup frames. Initial samples were 283 ms public and 117 ms beta at 559 × 419, 1417 ms V3 at 870 × 652 (69 calls, 205385 triangles). Runs overlapped briefly on a shared CPU. These noisy startup timings do not rank hardware performance. The V3 tutorial covers the animal and its initial resolution costs over twice as many pixels.

## Data and credits

Park assets, licences and wildlife research follow the [V3 documentation](../through-wild-eyes-v3/README.md). The riverfront uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL, including museum way 907626857 and parts 1415865381–1415865383. See js/riverfront-data.js for source ways. Local projection from 150.995 E, 33.81 S uses 111320 cos(33.81°) m/degree east and 110950 south. Heights, plantings and skyline are approximate.

After edits run python3 tools/sync-mobile-touch.py then python3 tools/twe/definitive.py from the root. The latter stamps only this edition.

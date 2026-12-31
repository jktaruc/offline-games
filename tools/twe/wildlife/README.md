# Through Wild Eyes wildlife review

Start with [flight muscles, grooming and branch contact](BIOMECHANICS.md) for the current two animals, editable Blender files, comparison Lab and remaining checks. The previous pass covered [flight, landing and feeding](KINEMATICS.md). See [wildlife portraits](PORTRAITS.md) for the earlier graphics and close-up camera work. The [flight review](FLIGHT.md) covers wingbeats, turning and glide control. The [flying fox and cockatoo review](DUO.md) covers the earlier rig and footing changes. See [the seven-animal camera and photo playtest](PLAYTEST.md) for the roster and earlier camera changes. The [previous visibility pass](VISIBILITY.md) covers distant birds and flying fox roosts. Earlier passes cover [foot placement and roost spacing](FOOTING.md) and the [branch grip study](GRIP.md). See also the [motion review](REALISM.md) and [anatomy and animation review](ANATOMY-POLISH.md). The [field review](FIELD-REVIEW.md) records the photographs and timed footage. The [seven-species pass](SPECIES-PASS.md) documents the earlier preview and lab.

## Original flying-fox benchmark

The target is Definitive Edition at `73e82d7ebb4948286390a6e981e2fce1c27dcf2c`. It has the seven V3 controllers, the painted V2 family of player models, mapped sites, tour replay, the river mode and the existing 2D fallback. This first pass was a **flying-fox benchmark for review**. No species has passed the photographic, motion and device gates. The other six player models and the NPC implementations remain at baseline.

## Running the private builds

From the repository root, with Python 3, Git and tar installed, run

```sh
python3 tools/twe/wildlife/serve.py
```

- [Wildlife Lab](http://127.0.0.1:8771/lab/) loads game modules and the atlas without building a park. Select a rig, then drag to orbit. Use Frame head for close inspection of supported player rigs. Frame grip selects a supported pose and centres the feet. Fit resets the centre. The lab can display a local reference image, which stays in the browser. Use the branch cylinder to inspect foot contacts. The slope is adjustable through ±30 degrees. The cylinder is a measurement aid, excluded by default.
- [Wildlife preview](http://127.0.0.1:8771/through-wild-eyes-wildlife/?q=low&autostart=1&species=flyingfox) and [pinned baseline](http://127.0.0.1:8771/through-wild-eyes-baseline/?q=low&autostart=1&species=flyingfox) each have their own path, service worker scope, cache prefix and schema 5 save key. The prefixes are `twe-wildlife-` and `twe-baseline-`. The server binds loopback. Supply a different port as the first argument if needed. Restart after changing game code. Use a fresh browser context for repeatable measurements.
- The development server runs the existing version stamper on temporary copies. It exposes the existing private dog and chick factories in two extra lab-only modules. They stay out of the game manifest. The shared park assets on this branch match the baseline. If the park subsequently changes, the lab still compares the old and new rigs against the **current** shared renderer.
- Baseline + Wildlife renders two rigs with the same clock and camera. The joint view connects procedural pivots and, on the revised fox, the control points that drive the fingers and hind legs. It does not invent bones for static meshes. Select Normals or Wireframe to inspect geometry. The normal material omits the shader's relief. Counts include visible diagnostic objects, so disable them and select Material before profiling. Mesh bytes count index and attribute buffers only.

## Assessment

The table records neutral player / NPC geometry from the lab with the first pose selected. Each pair is triangles and draw calls. Hidden fans and high-detail geometry kept for other poses can cost additional memory. NPC means the typical ambient detail setting. Life Story scale variants can use other settings.

|Animal|Player|NPC|Visual and motion review|
|---|---:|---:|---|
|Grey-headed flying-fox|18,084 / 5|4,116 / 42|The original painted 16,236-triangle loft has a recognisable muzzle, brown corneas, whiskers, russet mantle and a veined patagium. V3's plain rig has better leg articulation but a much coarser membrane. Kept the painted foundation. The revised rig exposes cupped ears, reduces forehead stretching, separates the finger rays and flexes the wrist over a continuous span. New toe curl, leg IK, moving jaw, ear flicks and mantle motion. The 1.125 m glide span is a rendering measurement. The knee bend, collar transition, wrist fold, limb proportions and rapid inversion still need field comparison.|
|Sulphur-crested cockatoo|15,116 / 8|5,540 / 7|Preserve the painted skull, hooked mandibles, eye dome, folded coverts, yellow crest and spread tail. The V3 NPC has an expressive crest and independent legs but plainer surfaces. Player walking mainly bobs the root and flattens the toes. Check alternating grips, climbing, folded-shell swaps, preening and speed matching before approval.|
|Pacific black duck|12,056 / 7|2,976 / 9|The painted player has strong eye stripes, bill contour, overlapping brown plumage, speculum and webbing. Keep the separate wing panels, paddle and dabble controls. The flock loses fine feather edging. Inspect toe contact, the transition through the waterline and head reach on land.|
|Australian white ibis|16,416 / 12|3,700 / 12|Strong decurved bill, dark head, jointed bare neck and long legs. The neck rings and uniformly white torso expose hard transitions. Verify probe depth, folded wing edges and long-toed stance on uneven ground.|
|Common brushtail possum|15,656 / 21|3,190 / 21|Pointed ears, dark muzzle, pink nose, clawed paws and articulated brush read clearly. Smooth intersecting volumes and a segmented tail lack directional fur. Branch travel, rearing and leaping need digit contact, scapular motion and landing checks.|
|Eastern water dragon|6,638 / 22|2,264 / 22|Long taper, bands, crest and splayed feet distinguish this rig. The angular snout, rigid leg segments and simple eyes lack lids and scale relief. Check body clearance in the bipedal run, climbing grip, lateral swim wave and toes on the bank.|
|Laughing kookaburra|8,990 / 11|2,900 / 11|Deep two-tone bill, eye stripe, shoulder colour and barred tail distinguish this bird. The smooth pale chest, round eye and wing roots remain simplified. Retain watch, pounce, bill opening and prey-bashing. Review strike extension and landing stance.|

### Other visible animals

- The camp's stationary wrapped fox is a 96-triangle turned profile. The fly-out uses a five-triangle shader silhouette. Each is one instanced draw per batch. Both lack face, fingers and gripping detail and should remain distant representations. The lab displays one instance at a time. NPC wings still use the original low-detail joint hierarchy. The 42 draws of a nearby companion are a batching candidate.
- Ducklings use a single 792-triangle mesh with a short bill, eye band and swimming bob. The cockatoo and kookaburra nest groups show heads only, 304 / 4 and 672 / 12 respectively. Begging movement is present. These simplified heads are suitable only in their hollows. Flying-fox pups, parents, mates and fledglings reuse scaled companion rigs. They have no separate anatomical growth model.
- Kookaburra prey are pooled targets. The worm is a curved tube (80 / 1), beetle a dark body and head (116 / 2), grasshopper a green body with angular legs (112 / 3), and skink a head, fusiform body, short legs and conical tail (256 / 7). There are no individual eyes, scale or cuticle relief, joint rigs or reliable foot contacts. Retain as small distant prey pending the benchmark.
- The domestic dog accompanying walkers (520 / 11) is a capsule body with a tapering snout, simple nose and ears, straight leg pivots and wagging tail. It has a speed-dependent trot but needs separate paws, eyes and joint deformation for close views.

## Reference and asset register

Review material already in the repository includes the [species research](../../../through-wild-eyes-v3/docs/SPECIES_DESIGN.md), [sensory notes](../../../through-wild-eyes-v3/docs/ANIMAL_SENSES.md), [V3 geometry credits](../../../through-wild-eyes-v3/docs/ASSET_MANIFEST.md), [painted atlas provenance](../../../through-wild-eyes/docs/ASSET_MANIFEST.md), [park credits](../../../parramatta-park-v3/docs/ASSET_MANIFEST.md) and [map attribution](../../../parramatta-park-v3/docs/GEOGRAPHIC_DATA_SOURCES.md). The old edition captures and Pip timing reference are game and character references. They cannot validate wildlife anatomy.

The original benchmark predated the [photo and video comparison](FIELD-REVIEW.md). The initial reference collections were [Pteropus poliocephalus](https://commons.wikimedia.org/wiki/Category:Pteropus_poliocephalus), [Cacatua galerita](https://commons.wikimedia.org/wiki/Category:Cacatua_galerita), [Anas superciliosa](https://commons.wikimedia.org/wiki/Category:Anas_superciliosa), [Threskiornis molucca](https://commons.wikimedia.org/wiki/Category:Threskiornis_molucca), [Trichosurus vulpecula](https://commons.wikimedia.org/wiki/Category:Trichosurus_vulpecula), [Intellagama lesueurii](https://commons.wikimedia.org/wiki/Category:Intellagama_lesueurii) and [Dacelo novaeguineae](https://commons.wikimedia.org/wiki/Category:Dacelo_novaeguineae). See the field review for the individual files and their licences. For the fox, match a side portrait, an underside glide, wrist recovery footage and a full roost inversion with the toe side visible. Record source, angle, age class and licence before accepting each comparison.

All revised geometry, weights, movement code and lab tools are project work. The same project-generated 1,024-square WebP and Three.js r187 bundle remain local. There are no new third-party runtime dependencies, imported models, wildlife recordings or remote textures. The existing shader approximates fur relief from luminance and transmitted light on opaque membrane geometry. It is not a measured optical model. The first-person eye offset and damping are artistic comfort choices. Existing vision modes, reduced motion and sensory caveats still apply.

## Integration

1. Keep this work isolated until combined review. Use the source commits separately from the commits named Stamp or Regenerate. Alternatively rebase the feature in a separate integration worktree, resolve all semantic changes first and regenerate the build IDs last. The generated import queries touch many modules even when their source logic is unchanged.
2. `js/ronin-wildlife/contact.js` receives a site with a world-space unit `dir`, radius `r` in metres and the animal's yaw in radians. The existing motor supplies the underside world position. The returned local slope, heading and radius affect only rendering. Wind magnitude is read from the existing environment. No dependency on ronin-vegetation, no writes to trees and no changes to collision, locomotion physics or input.
3. For later integration the vegetation owner should keep compatible branch sites or adapt new samples to the same fields. A future contact event can pass world position, velocity, radius and time to grass and foliage renderers. No foliage deformation is connected on this branch. Test steep, bent and moving supports, branch turns, trunk clearance and simultaneous effects on real hardware. The current grip approximates circular branches and clamps radius to 12–45 mm.
4. Reconcile changes in `movement.js`, `portrait.js`, `camera.js` and `models/coat.js` by hand. Preserve both sets of assets in the build pipeline, then run the commands below. Worker code, save schema, touch adapters, park, world, renderer and vegetation are unchanged. No preview should be published from the production path. The current Pages workflow is main-only.

## Test commands

Run from the repository root with Playwright, Chromium and Node available. The lab checks require the private server on 8771. The game regressions require a second server at the repository root on port 8770. Start it with `python3 -m http.server 8770 --bind 127.0.0.1`. Use a dedicated test origin. Never point tests at a player's existing profile.

```sh
python3 tools/sync-mobile-touch.py
python3 tools/twe/definitive.py
python3 tools/check-mobile-touch-coverage.py
python3 tools/sync-mobile-touch.py --check
export CHROME_BINARY=/usr/bin/chromium RONIN_URL=http://localhost:8770
node tests/mobile-touch.cjs
node tests/through-wild-eyes-definitive/saves.mjs
node tests/through-wild-eyes-definitive/contact.mjs
node tests/through-wild-eyes-definitive/run.cjs
node tests/through-wild-eyes-definitive/tour.cjs
node tests/through-wild-eyes-definitive/film.cjs
node tests/through-wild-eyes-definitive/offline.cjs
node tests/through-wild-eyes-definitive/wildlife.cjs
node tests/through-wild-eyes-definitive/wildlife-perf.cjs
```

For capture runs create two empty directories, pass each via `SHOTS` to wildlife.cjs, and set `BASELINE=1` for the original. Run `python3 tests/through-wild-eyes-definitive/compare-wildlife.py BEFORE AFTER` with Pillow on captures from the same renderer to check unaffected views and frame edges. The frames directory holds a 24 Hz simulated turntable. The film output rate is independent of measured frame rate. For matched performance use wildlife-perf.cjs alone after the other tests finish. Its default is a 1024 × 768 Chromium touch context and the Low preset. JavaScript heap and WebGL resource counts do not measure device GPU residency.

### Release checks still required

Use the same route, weather, camera, device orientation and resolution across builds. Capture steady-state frame times, 1% lows and memory pressure after ten minutes at the roost and during flight with companions. Repeat on iPad mini 4 Safari 15.8.x, a recent iPad, Android Chrome and a capable desktop. Test rotation, multitouch, interruption, menu scrolling, saved progress, warm offline recovery and a worker update with old tabs open. Check the installed PWA and 2D fallback. Repeat with vegetation enabled. Keep 30 and 60 FPS as targets until hardware results support them.

## Verification log

Tested Definitive build `0e8e4e532d` and the isolated `883ede5674` preview against `5e06253dd7` (the pinned code with a different storage prefix).

- Chromium with SwiftShader passed the Definitive save migration and isolation checks, controls, embedded map, social flight, collisions, species and mode matrix, water takeoff, accelerated return route, seven tours, replay and restoration, film layouts, and warm 3D and 2D offline reopening. The assisted route finished in 4.3 game minutes. Accelerated simulation omits repeated lighting updates in some checks. Mode entry does not cover every campaign to completion.
- The lab exercised 24 rig and detail combinations, including seven player rigs and their NPC counterparts. Checked transform and vertex finiteness through changes of action. All 87 matched non-player-fox views were identical on this renderer. The five main fox angles changed. Both sequences kept the full silhouette in frame at all 120 samples. These are regression checks, not anatomical certification.
- On the revised rig the ankle and membrane corner coincide. All ten toes had a vertex within 3 mm of a 20 mm radius test cylinder at slopes of 0 and ±0.45 radians. The tests also check stride periodicity, IK link lengths, idle uploads, first-person visibility and replay vertex restoration.
- Touch coverage classified 69 pages with 57 protected outputs. The repository touch suite passed all 57 entries in both orientations and its nine offline targets using the documented localhost origin. An initial run from the numeric loopback address switched hostnames in the synthetic iframe. This Chromium denied that frame local storage. The successful localhost run uses a same-origin frame. Cross-origin storage remains unverified.
- External reference pages and the Playwright WebKit download returned HTTP 403 in this environment. No physical-device results. Targets iPad mini 4; physical-device testing pending.
- Both private builds acquired their own worker scope, wrote their own save and reopened offline with a preference restored. The production and vegetation test keys and cache canaries survived.

### Matched cost

Playwright 1.62.1, Chromium 156, SwiftShader, fresh mobile contexts in series, 31 frame intervals after warmup. The viewer used a 744 × 768 buffer with the flight clip. The 1024 × 768 tablet viewport used a 512 × 384 buffer for the Low camp scene. Counts are a final-frame snapshot. Peak heap is the largest sampled JS heap size after explicit collection before each run.

|Scene|Median interval|95th percentile|Draws|Triangles|Peak JS heap|
|---|---:|---:|---:|---:|---:|
|Baseline viewer|50.0 ms|66.7 ms|5|16,236|8.71 MiB|
|Wildlife viewer|50.0 ms|100.1 ms|5|18,084|9.07 MiB|
|Baseline camp|483.2 ms|950.0 ms|32|183,692|59.18 MiB|
|Wildlife camp|500.1 ms|666.6 ms|32|185,540|60.05 MiB|

The fox uses 819,592 bytes of geometry attributes and indices, up from 746,456. Both versions have five geometries and one texture in the isolated run, and 56 geometries and 22 textures in the park sample. The two frame-time tails move in opposite directions. These short software-rendered samples do not establish an improvement in sustained performance or verify the frame-rate targets. Use the dedicated performance test for timings. The screenshot sweep also records diagnostic timing while other tests may be running.

# Flight muscles, grooming and branch contact

Through Wild Eyes · Grey-headed flying fox and sulphur-crested cockatoo

This pass builds on the existing painted animals, their flight controllers, branch registration and camera. The combined preview keeps the other five playable rigs off the selection screen. Their NPCs and saved records remain in place.

| Version | Source | Combined preview |
| --- | --- | --- |
| Earlier | `f88f70a657ab2c51f57f6e6e69390fa1e29c4c42`, build `fe4af7c59b` | `9342f41ba09be0de918244f5ed45ed1a4fe98ba6`, build `6fc43b77b1` |
| Revised | `feature/wildlife-biomechanics`, build `a8bf15d213` | `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490`, build `ffbb1ae271` |

## Grey-headed flying fox

The key landmarks in the flight and roost photos are a long dark muzzle, a grey crown, the rusty collar, slender legs and fingers supporting a broad dark membrane. The mantle now rolls over the shoulder and narrows toward the pelvis. The Blender mesh includes a short undercoat and 1,250 longer, swept locks with a change of direction around the collar. The old head, thumb, leg and membrane topology remains. The forearm has a fuller upper section.

In the [field footage and photo credits](FIELD-REVIEW.md), Getty 1437613969 shows the animal turning its head before the wrist moves. Reviewing frames from 5.4 to 6.4 seconds helped distinguish wrist opening from a shift of the entire body. In the Lab try **Scratch**, then **Stretch** with the skeleton and support visible. One forearm reaches while the feet remain on the perch. In the park the animal also yawns, licks, tracks passing colony members and adjusts its grip. Calls and activity interrupt a resting bout.

Releasing the branch adds gravity for 112 ms. The wrists remain near the body for the first 94 ms of the release. These intervals are animation choices. **Fly** shows four coupled elastic regions on each side. The fingers constrain the edges while speed, stroke, bank, wind and flare affect the interior. The sampled model flexed up to 11.7 mm between ribs. This spring system drives the rendered wing, independent of the flight forces. The samples do not establish real membrane stiffness, muscle strength or an exact species wingbeat.

## Sulphur-crested cockatoo

The flight and perched photos by Charles J Sharp show pale, separated outer feathers, a rounded breast, a long pale tail and a crest that sweeps behind the forehead. The new body has paired pectorals, a keel, haunches and 240 staggered contour feathers. The separate head, articulated bill, crest, folded coverts and gripping toes are retained. Ten primary feathers on each hand flex and twist with different offsets. The wrist sweeps under the folded coverts. The tail has its own fan and flex controls.

In the Sydney ground clip the bird pivots, leans and lets its tail follow. The 2.2–3.2 s sequence is particularly useful for the relationship between head, back and tail. **Walk** has a steadier support interval and a quicker forward head movement. **Groom** turns the bill over the left shoulder. **Call** shows the lifting crest, pupil constriction and lid movement. The crest display in Getty 2193206633 and the launch in 627606424 were used for the order of movement. The latter is slow motion. Its playback speed cannot supply a real wingbeat frequency.

**Climb** in the Lab shows the hooked upper bill meeting the next support before the foot transfer. The park uses this movement only if a narrow higher branch lies within the reach test for the bird's current heading. The existing Hop across action still handles longer gaps. The two gauges in the Lab are synthetic supports for inspection. Real park branch position, orientation and the animal's approach determine whether this action occurs. Continuous trunk climbing remains outside this transfer.

## Inspection

The downloadable Wildlife Lab runs from a local HTML file. Choose Player detail, both versions, a side view and a pose. Pause, zoom or frame the head or grip. Restart pose returns to the end of the one-second settling period and rewinds an attached local video. Step advances both at the selected rate from 24 to 120 Hz. Drag around to inspect the opposite side. Local video stays in the browser and the PNG export contains only the render. The earlier build lacks several actions, so the left animal can stay at rest when the right animal performs a new action.

The Lab comparisons share camera, lighting and inputs. The movie uses a fixed simulation step and 24 fps output, independent of renderer throughput. The park flight benchmark pins both cameras to the same coordinates. The ordinary playtest pictures allow the live camera and controller to follow the animal, so their framing may vary.

## Assets, editing and integration

* Blender 4.3 and Node build two original skinned thoraces, each with eight joints and at most four normalized influences per vertex. The GLBs contain only the moving trunk, custom paint channels, UVs and rig. The full animals combine those skins with the existing procedural face, wings, legs and feet. The editable Blender scenes include the packed paint atlas and lockable fitting guides in one flight pose. The guides have no animation keys. The game supplies the movement.
* Both GLBs together add 1,287,504 bytes before transfer compression. They share the existing project-generated WebP. See the [paint provenance](../../../through-wild-eyes/docs/ASSET_MANIFEST.md), [Three.js licence](../../../parramatta-park-v3/js/vendor/THREE_LICENSE) and [field sources](FIELD-REVIEW.md). All additional shapes, weights, shaders and motion are project work. The reference photographs and videos remain with their respective creators and have not been bundled.
* Run the commands below from the repository root. Keep the prepared art directory outside the checkout. Rebuild after modifying geometry and review both the rest pose and the moving joints. The pack command needs esbuild. The optional baseline revision must exist in the checkout.

```sh
for id in flyingfox cockatoo; do
  blender -b --factory-startup --python-exit-code 1 -P tools/twe/wildlife/sculpt/sculpt.py -- "$id" /tmp/ronin-art
done
python3 -B tools/twe/definitive.py
python3 -B tools/twe/wildlife/pack.py /tmp/Wildlife-Lab.html --baseline f88f70a657ab2c51f57f6e6e69390fa1e29c4c42
node tests/through-wild-eyes-definitive/wildlife-biomechanics.mjs
node tests/through-wild-eyes-definitive/wildlife-replay.mjs
```

Use `tools/twe/visual-overhaul.py` with a separate clean site checkout without the preview folder for staging. Point `RONIN_URL` at the staged site and run `node tests/through-wild-eyes-definitive/wildlife-skins.cjs` with Playwright Chromium. See the [wildlife tools](README.md) for the full regression workflow.

Medium, High and Ultra load local skins alongside the park. Low and missing or invalid assets use the prior painted trunks with the revised motion. The offline manifest includes both skins for later preset changes. The renderer reuses the body draw. Dynamic presets can reduce the outer layer after two slow sampling intervals. Photo mode or a recovered frame rate restores the full draw range on the next sample. Distant animals keep the lighter existing rigs.

When integrating, check `game.js` and `portrait.js` for asset initialization, `movement.js` for branch transfers, `tour.js` for variable-length feather pose channels, and `tools/twe/definitive.py` for offline asset enumeration. The only vegetation edit adds a short contact shadow to the wood shader in `ronin-vegetation/foliage.js` using the existing world-space contact point. This approximates occlusion around the grip. There is no new render pass, tree geometry, collision or gameplay dependency. Keep the current service worker, controls, save keys and two-species preview generator. Regenerate import stamps after resolving any overlap. The publication contains only the isolated preview folder.

## Contact and animation checks

At 30, 60 and 120 simulated steps per second the sampled fox grip stayed fixed during the four new poses. The moving thumb passed within 0.8 mm of the chosen local cheek point. The cockatoo's bill came within 3.5 mm of a sampled covert vertex during preening. During the full hold on a synthetic rising branch the upper bill stayed at the target within floating point precision. These distances refer to virtual rig landmarks. A failed early preening fixture kept the flapping flag on while perched. It now uses the same resting inputs as the game.

A replay check seeks 40 frames in a shuffled order for each animal. The first pass exposed a stale wing value when a change fell below the old upload threshold. Exact comparison of the active channels and zeroing settled actions removed the discrepancy. The rerun matched 1,002,240 wing components and 145,200 crest components across those samples.

## Remaining checks

Inspect low oblique light, extreme branch slopes, foot clearance on narrow forks, wing intersections and quick reversals on physical devices. Where the bill cannot reach a branch, the wider hop is intentional. Rare transitions and feather overlap can still need artistic tuning. Head tracking, blinking, pupil response, the duration of grooming and the spring constants are approximations. This review does not certify biological accuracy frame by frame. Verify sustained frame rates, thermal behaviour, memory pressure, multitouch, rotation, interruption, save recovery and offline launches in real Safari, Chrome and installed PWAs. No itch.io upload was changed.

## Software rendering measurements

These results use Chromium with SwiftShader and an emulated 1024 by 768 mobile viewport on the Cloud host. They do not measure physical GPU usage, VRAM, temperature, battery life or a phone's frame rate. Each arrow goes from the preceding version to this one.

| Player at rest in the Lab | Triangles | Draws | Geometry KiB |
| --- | --- | --- | --- |
| Flying fox | 20,992 → 24,848 | 5 → 5 | 1,139 → 1,541 |
| Cockatoo | 17,960 → 24,428 | 11 → 11 | 1,090 → 1,538 |

For this table the earlier and revised geometries were inspected with their respective Lab versions. The new counter includes relative pose arrays and bone matrices, which the older release did not include. For a comparison using one counter, use the gallery. Geometry bytes exclude driver overhead and textures.

The separate 31-frame test recorded 116.7 → 133.3 ms median for the isolated detailed flying fox, with 5 draws and one extra texture for skinning. The park at Low measured 466.6 → 450.0 ms median with 36 draws in both builds. Its 95th percentile was 566.7 ms for both builds. The measurements show the extra rendering cost in a close-up. They do not establish a change in sustained performance in the park.

The paired flight test holds translation and camera fixed with powered strokes, wind and vegetation running. After settling each pose, the benchmark warms up for three frames and samples twelve with synchronous pixel readback. High includes the extra shadow and post-processing passes in its counters. We ran Low in both orders and repeated High for the fox in reverse order. GL time comes from WebGL timer queries. Heap measures the peak sampled JavaScript heap. Call counts refer to the whole frame, unlike the Lab figures.

| Preset and launch order | Animal | Median ms | Mean GL ms | Calls | Triangles | Heap MiB |
| --- | --- | --- | --- | --- | --- | --- |
| Low, earlier first | Flying fox | 301.8 → 309.8 | 302.0 → 308.7 | 29 → 29 | 183,936 → 183,912 | 69.4 → 69.6 |
| Low, earlier first | Cockatoo | 411.6 → 410.6 | 416.9 → 409.3 | 105 → 105 | 306,722 → 306,722 | 70.7 → 70.9 |
| Low, revised first | Flying fox | 293.2 → 293.2 | 301.1 → 304.4 | 29 → 29 | 183,938 → 183,914 | 69.4 → 69.4 |
| Low, revised first | Cockatoo | 413.7 → 353.6 | 415.7 → 363.3 | 105 → 105 | 306,722 → 306,722 | 70.6 → 70.9 |
| High, earlier first | Flying fox | 2539.2 → 3,053 | 2606.0 → 3056.7 | 117 → 117 | 1,780,673 → 1,796,097 | 92 → 95.4 |
| High, earlier first | Cockatoo | 3872.2 → 3863.4 | 3925.4 → 3845.6 | 440 → 440 | 2,925,625 → 2,951,497 | 93.2 → 96.5 |
| High, revised first | Flying fox | 2589.3 → 2536.6 | 2623.8 → 2524.9 | 117 → 117 | 1,780,673 → 1,796,097 | 92 → 95.2 |

SwiftShader's GPU process used 3.8 to 3.9 CPU cores across these captures. On Low, navigation to the first completed render in three fresh local browser contexts per build took a median of 12.22 → 11.27 seconds. This includes shader startup. The controller, painted pose and world matrix benchmark in Node v24.22.3 took 823.3 → 875.5 microseconds per flying fox update and 10.8 → 10.0 microseconds per cockatoo update, excluding the renderer. The evidence archive contains raw samples.

## Regression coverage

* Browser checks exercised the gameplay matrix, flight and turns, the guided tours and replay, river mode, photos, feeding, save migration, hidden-species records, interruption, paired input, rotation, iframe gestures and warm offline sessions. Both animals took off and landed in a separate playtest. The five fixed terrain views had identical camera metadata and pixels to the previous run.
* Both roster configurations were staged separately. Only the two-species version is published. The two-species worker update left the other cache names intact. Offline high-detail flight, the per-species fallback on a deliberately truncated file and Low without wildlife GLB requests are covered in the dedicated skins test.
* The Lab swept all 24 player, NPC and small-animal variants. All 120 turntable frames stayed inside the viewport. A separate offline studio check covers frame stepping, camera tools, local references, repeatable climbing, PNG export, lighting, materials, wireframe and skeleton display.
* Playwright WebKit ran the preview on desktop in both tablet orientations, including input release, menu scrolling and fresh offline navigation. The live tests use Chromium. Physical testing remains outstanding.

## Interpretation

The first High flight comparison was about 20 percent slower for the fox. With the revised build launched first it was about 2 percent faster. The paired runs therefore do not establish a consistent change in frame time. The additional mesh data and skinning cost are real. High used about 3 to 4 MiB more peak JavaScript heap in these flight samples. High navigation to the started flag took 18.09 and 19.74 seconds in the revised build versus 8.98 and 6.82 seconds previously. Those two observations include the full scene and shader startup on a software renderer. They warrant separate cold and warm checks on hardware. The Low path avoids fetching the skinned bodies for rendering. Its separate first-render measurements above include a blocking pixel read and are not directly comparable to the High started flag.

Use the private comparison Lab to inspect subtle changes before deciding on a production release. Keep production at the existing version until visual and physical performance acceptance.

# Through Wild Eyes • Wildlife inspection build

The [field review](FIELD-REVIEW.md) records the subsequent private revisions and new WebKit coverage. The instructions below document the published build. Use source `2f4e8b2` to reproduce that earlier snapshot.

The source worktree starts at integration commit `9e4eb075749bb05e9e4b0c3ba50df30a5ef62bcf`.
The lab's original camera subject comes from `73e82d7ebb4948286390a6e981e2fce1c27dcf2c`.
The dedicated preview worktree starts at `842e64b40afc1ba9a4d4efff0511a2b4abcdb4e5`.
The published Pages snapshot is `adb1e7397148681fa1af1fc3bd7bb3fb28ce8c92`, build `2b2dc7beaf`. Only the visual overhaul preview directory changes in this snapshot.

## Where to look

| Subject | Changes to inspect | Further visual checks |
| --- | --- | --- |
| Grey-headed flying fox | Retained the painted benchmark, adjusted the forehead projection, mantle and guard hairs. The same compact wing and face rig now drives close companions. The nearest roosting animals use one instanced, baked version of the hanging pose. | Compare the wrist on recovery, hip rotation on inversion and feet on uneven bark. Inspect the mantle against side photographs. |
| Sulphur-crested cockatoo | Separate lower beak, opposing toe pairs and separate shank controls. Sidling and walking advance with distance. Grip reacts to the support radius, angle and slope. Added bill, head and crest coordination for calls and preening. | Check the folded wing swap, mandible pivot, upper leg overlap at full stride and the reach of both pairs of toes. |
| Pacific black duck | The existing painted eye band, bill, wing fan and green speculum remain. Nine extra swept rows on each folded wing, nasal detail, moving head, paddling and land steps. | Review the breast waterline, foot clearance in quick turns, dabble and launch. |
| Australian white ibis | New breast contour, continuous weighted neck on the player, eye and bill details, long curved digits, distance-based step and ground-height correction. | Inspect the S curve and bill tip during probing and the position of the hock on landing. |
| Common brushtail possum | Contoured face and torso, whiskers, ear response, tapered claws, opposing digits, directional fur and an eight-joint skinned brush. | Review foot rotation on narrow trunks, tail compression in a tight curl, leaps and the shoulder transition. |
| Eastern water dragon | Banded nine-joint tail, irregular scale height and roughness, throat folds, brow, iris, blinking eyes and unequal digits. | Compare the move from a splayed stance to a sprint, wave amplitude in water and belly clearance while basking. |
| Laughing kookaburra | Curved head and breast, barred belly, blue shoulder rows, streaked cap, pupil, moving jaw and claw tips. | Inspect crown silhouette, shoulder fold, pounce, bill reach and the landing grip. |

## Other wildlife

The lab offers player and NPC versions of all seven. It also contains ten smaller or grouped models. The two sets of nestlings have species-specific bills and independent movements within the existing hollow. The duckling has folded wings, small feet and highlights. The dog has separate upper and lower legs, muzzle, eyes and toes. Prey retain their existing targeting and pooling. The skink has a moving tapering tail. The beetle has a divided wing case, the grasshopper has enlarged hind limbs and both have antennae. The worm has body rings and a raised band.

Near roosts show at most four portraits on Low and ten otherwise. They turn into the original distant representation with a 12–14 m hysteresis band. A shared pose saves joint and membrane work per individual. It cannot grip each individual branch independently. The outbound stream is a shader silhouette with finger scallops and delayed wing tips. Keep the nesting heads, small prey and distant silhouettes out of close-up hero shots.

## Anatomy and interaction boundaries

The rig utilities live in `through-wild-eyes-definitive/js/ronin-wildlife/`. They work in metres in a local frame with negative Z forward.

* The existing species table and motors still choose actions, physical contacts, turn rates and progression. The pose layer samples the resulting states. A short observer response reads nearby threats or manual look direction. It does not feed back into the flight, hop or approach motors.
* The walking solver plants a possum or dragon foot with two fixed links and a species-specific bend direction. It clamps reach and ignores drops larger than 32 mm. Tucked, climbing, jumping and running poses retain their authored arcs. Birds use stepped contacts and local support samples. The fox uses the existing knee and ankle solution. Supporting cylinders remain an approximation of irregular bark.
* The player ibis neck and the two long tails use normalized joint weights. The bat retains CPU deformation of the web and fingers. Rigid pivots continue to drive the other parts. Replay keeps the original transform and deformation snapshot mechanism. All joints exist before a tour starts.
* Three cached 128 × 128 RGBA maps encode pigment, height and roughness. Their base level totals 192 KiB and the complete mip chains total about 256 KiB. They are synthesized locally and sampled in joint space. No extra download is required. The original compressed atlas and the duck's canvas remain local. No new external models, photographs, recordings or textures ship with this pass.
* The environmental contract is still `js/habitat-contact.js`. Keep the park's shared wind, sun, support sampling and vegetation shader uniforms. The near grass and fern displacement follows the player. The NPCs retain their existing terrain, shadow and animation update policy. The four graphics presets and reduced-motion controls retain their original settings.
* The new eye offsets, field-of-view adjustments, upright bat horizon and optional walking motion are artistic comfort choices. Reduced motion removes walking bob and bank roll. The sensory modes remain interpretations. See [the underlying sensory research](../../../through-wild-eyes-v3/docs/ANIMAL_SENSES.md). No eye camera gives a measured reconstruction of animal perception.

## Inspection and reproduction

Run the following from the source root. Preserve the audit baseline in local Git history. The development server stages two temporary copies and serves them on loopback only.

```sh
python3 tools/twe/definitive.py
python3 tools/twe/wildlife/serve.py 8771
```

Open [Wildlife Lab](http://127.0.0.1:8771/lab/) on the host. For a portable, private version, install the esbuild CLI locally and run the following command. The output needs WebGL 2. Open the single file locally or serve it on loopback when file navigation is restricted. The lab stays out of the game's worker cache.

```sh
python3 -B tools/twe/wildlife/pack.py /tmp/Wildlife-Lab.html
```

Select a rig and a detail level. Use Baseline + Wildlife for an identical camera. Load a local photograph or muted video to compare against a field reference. Each step advances the simulation and loaded video by 1/24 second. The PNG export captures only the rendered scene. The file and media remain in the browser. The species link opens an external reference collection only on explicit selection.

```sh
T=tests/through-wild-eyes-definitive
node "$T/contact.mjs"
node "$T/wildlife-joints.mjs"
mkdir -p /tmp/wildlife-before /tmp/wildlife-after /tmp/wildlife-motion
SHOTS=/tmp/wildlife-before BASELINE=1 node "$T/wildlife.cjs"
SHOTS=/tmp/wildlife-after node "$T/wildlife.cjs"
python3 "$T/compare-wildlife.py" /tmp/wildlife-before /tmp/wildlife-after
SHOTS=/tmp/wildlife-motion node "$T/wildlife-motion.cjs"
# Optional silent clips need FFmpeg with drawtext and libx264, plus ffprobe
python3 tools/twe/wildlife/reel.py /tmp/wildlife-motion /tmp/review
node "$T/wildlife-studio.cjs" /tmp/Wildlife-Lab.html /tmp/review/clips/flyingfox.mp4
```

The lab checks finiteness, normalized weights, layout, view bounds and visible changes. It does not infer credibility from geometry counts. Run `wildlife-perf.cjs` in isolation. See [combined testing instructions](../VISUAL_OVERHAUL.md) for fixed camera benchmarks and the browser suite.

The export test uses the generated flying-fox clip as a local media fixture. It checks file handling, view controls and stepping offline. This recording is not a zoological reference. The exported movie contains 16 rendered frames per simulation second. The separate flying-fox framing test samples at 24 Hz.

## Review and integration

Build and inspect the source in its own worktree. The only files outside the game on the source branch are the wildlife lab, its notes and tests. Imports and the generated manifest depend on the build digest. Regenerate them after resolving changes in game, movement, portrait, models, camera and ambient code. Generated query strings also change in vegetation modules. Keep the existing vegetation implementation and resolve only semantic edits before regeneration.

The existing preview already has a mobile entry, worker scope, cache prefix and save key. The staged update reuses only that preview's identifiers. It neither migrates production journals nor changes the root catalog. To roll forward after approval, verify the remote site revision, compare the preview-only diff and retain every intervening commit. Never apply the full source tree to the public game as a preview deployment.

To reproduce the exact preview candidate from this source, stage from the common pre-preview revision in a disposable worktree. Compare the generated preview to the snapshot. The original staging utility refuses an existing game directory. The deployment checkout retains the two mobile registrations made in the previous release.

```sh
git worktree add --detach ../twe-reproduction 73e82d7ebb4948286390a6e981e2fce1c27dcf2c
python3 tools/twe/visual-overhaul.py ../twe-reproduction
git -C ../twe-reproduction add through-wild-eyes-visual-overhaul tools/mobile-touch-targets.json tools/sync-mobile-touch.py
git -C ../twe-reproduction diff --cached --exit-code adb1e7397148681fa1af1fc3bd7bb3fb28ce8c92
```

### Acceptance status

See [measurements and test coverage](VALIDATION.md) for the earlier tests. The [subsequent field review](FIELD-REVIEW.md) compares all seven playable species with photographs and motion footage, credits the source media and separates private model changes from the published preview. Hardware and final art acceptance remain open.

Targets iPad mini 4; physical-device testing pending. Check iPadOS 15.8.x Safari, Android Chrome, a recent tablet and a capable desktop on the same route. Include a sustained 15-minute thermal run, GPU utilization, VRAM and process memory, 30/60 FPS targets, touch and interruption, installed offline reopening, low-memory recovery and two-tab service worker activation. Keep production unchanged until visual and performance acceptance.

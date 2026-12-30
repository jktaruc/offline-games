# Through Wild Eyes · Combined visual preview

See [the current playable roster and verification steps](wildlife/PLAYTEST.md). Default preview staging offers the cockatoo and flying fox. The five other animals remain as NPCs. For local tests that select all seven, use `--all-species` on a separate, private staging build. The historical commands below assume a checkout that predates the preview path. Use the original baseline `73e82d7` for staging and transfer only the generated preview directory to a checkout of the current site.

The [wildlife follow-up](wildlife/SPECIES-PASS.md) covers the seven-species development builds after the original combined preview below.

## Source and boundaries

The common baseline is `73e82d7ebb4948286390a6e981e2fce1c27dcf2c`. The integration worktree starts at wildlife `bdf2d5e18cd22f5da3c13c6e35618c7ff647bf98` and merges vegetation `5bbaff1633e8d5dcf1077322c1613fba93b0ba0c` in `53dc466`. The only source conflict was in the imports of `through-wild-eyes-definitive/js/game.js`. Both sets of imports survived. The existing builder stamps every local import and regenerates the manifest. A later integration should resolve the source imports and run that builder again. Keep the shared park's imports unversioned.

The wildlife feature supplies a flying-fox benchmark, rig utilities, inspection tools and tests. The other six playable models retain their prior geometry. The combined scene supplies their contact effects. See [wildlife audit, lab and asset provenance](wildlife/README.md) and [vegetation renderer, interfaces and asset licences](../../through-wild-eyes-definitive/js/ronin-vegetation/README.md). All runtime assets are local. No additional external art, runtime dependencies or network services were added.

## Renderer contract

* The host loads the park once, disables the legacy grass pass in this edition and initialises woodland after the riverfront. The four existing presets govern shadow maps, tree distances, close detail, textures and dynamic resolution. Aerial view and flight above 25 m skip the near layer. The player retains the painted rig where available. NPCs retain their existing LOD, animation and shadow policies.
* `js/habitat-contact.js` carries wind, contact and shadow uniforms. The host samples rendered position, heading, scaled body length, speed, swimming state and distance above the terrain. Replay follows the recorded root without advancing physics. The bridge stores no rig or journal. Grass and fern tips bend and rebound as the player passes. Roots remain fixed. A per-frame update leaves the instance buffers untouched. Nearby leaves move aside and the existing camera dither stays enabled. Only the player has this extra contact field.
* BranchIndex still extracts the top and bottom of the appropriate bark LOD. Birds stand on top. The fox rig uses radius and slope underneath. The shader attenuates branch motion around the contact to keep these points stable while retaining crown wind farther away. The bridge uses the physics wind heading. Plant oscillation, the travelling gust and the fox's fur response have independent amplitudes. The original water wakes, spray, feeding, climbing, social AI, leaf bursts and collision logic stay in place.
* Painted coats and the cloned duck material use the park sun vector with attenuated direct light in cover. Standard materials retain scene lighting. A soft terrain contact term follows the animal's yaw, scale and height. It fades on takeoff and clears on water. It supplements the existing shadow maps and works on Low. It covers terrain only. Habitat shading is a coarse approximation. The painted shader uses one focal light attenuation, so other users of that material share it.
* Above Low, visible patches have a second, padded per-plant frustum check ahead of instance uploads. A change in aspect or significant field of view invalidates the view cache. Roots use a spatial lookup. Related gums share one card. No extra render target, draw pass or global park shader edit is needed. Review shader injection points when updating Three.js, especially the park's wind anchor and terrain colour hooks.

## Isolated build

Use a fresh, clean **separate** site worktree. The staging command refuses an existing preview. It writes only the preview folder, one mobile registration and the existing worker rule. It builds the worker manifest against that checkout's shared park. Keep the generated edition and the integration source in separate commits on their respective branches. The development lab is outside the preview worker.

```sh
python3 tools/sync-mobile-touch.py
python3 tools/twe/definitive.py
python3 tools/check-mobile-touch-coverage.py
python3 tools/sync-mobile-touch.py --check
git worktree add -b preview/visual-overhaul-only ../visual-pages origin/main
python3 tools/twe/visual-overhaul.py ../visual-pages
git -C ../visual-pages add through-wild-eyes-visual-overhaul tools/mobile-touch-targets.json tools/sync-mobile-touch.py
python3 ../visual-pages/tools/check-mobile-touch-coverage.py
python3 ../visual-pages/tools/sync-mobile-touch.py --check
git -C ../visual-pages diff --cached --exit-code -- through-wild-eyes-definitive parramatta-park-v3
```

The preview path and mobile settings suffix are `through-wild-eyes-visual-overhaul`. The cache, journal and benchmark prefix is `twe-visual-overhaul-`. Existing workers, cache names, scope, production save keys and schema stay intact. Production updates still wait for all tabs using the previous build to close. Do not publish the source worktree in place of the site. At inspection time the Pages API reported legacy publishing from the root of main. The Actions mobile gate runs on main but its deployment steps are skipped in legacy mode. Test the exact staged tree locally before any separately authorised publication. The preview-only diff must be checked against the current site before publishing. No workflow or catalogue change is needed.

## Tests

Run each server in its own shell at the integration root. Use a private browser context. Use fresh processes for timed trials.

```sh
python3 -m http.server 8770 --bind 127.0.0.1
python3 -m http.server 8776 --bind 127.0.0.1 --directory ../visual-pages
python3 tools/twe/wildlife/serve.py 8777
# Start the vegetation test fixture separately
fixture=$(python3 tests/through-wild-eyes-definitive/vegetation-preview.py --fixture | tail -1)
python3 -m http.server 8773 --bind 127.0.0.1 --directory "$fixture"
```

```sh
export CHROME_BINARY=/usr/bin/chromium
export SHOTS="$PWD/../shots"
export WILDLIFE_ORIGIN=http://127.0.0.1:8777
export LAB_URL="$WILDLIFE_ORIGIN/lab/"
mkdir -p "$SHOTS" "$SHOTS/base" "$SHOTS/final"
T=tests/through-wild-eyes-definitive
for test in saves.mjs contact.mjs run.cjs tour.cjs film.cjs offline.cjs vegetation-checks.cjs visual-overhaul.cjs wildlife-perf.cjs
do
  node "$T/$test" || exit 1
done
BASELINE=1 SHOTS="$SHOTS/base" node "$T/wildlife.cjs"
SHOTS="$SHOTS/final" node "$T/wildlife.cjs"
python3 "$T/compare-wildlife.py" "$SHOTS/base" "$SHOTS/final"
node tests/definitive-compare.cjs public beta v3 definitive
RONIN_URL=http://127.0.0.1:8770 node tests/mobile-input-gameplay.cjs
RONIN_URL=http://127.0.0.1:8776 node ../visual-pages/tests/mobile-touch.cjs
```

For a real two-version worker update, pass the old and new preview directories to `node tests/through-wild-eyes-definitive/preview-update.cjs OLD NEW` at the root. Both builds must use the same unchanged park. The test switches its own loopback server from OLD to NEW with two game tabs open and checks deferred activation, removal of the superseded cache, retention of an unrelated cache and offline restoration of a fourth-generation animal. The two tested preview commits are `7e784bb` and `842e64b`.

## Measurements and acceptance

Serve archived baseline and raw merge on ports 8772 and 8774 respectively, including `parramatta-park-v3`. Run `python3 tools/twe/definitive.py` on the disposable merge first. Capture three variants without competing browser workloads.

```sh
for run in before:8772 merged:8774 after:8776
do
  export RONIN_URL="http://127.0.0.1:${run#*:}"
  export GAME_PATH=through-wild-eyes-definitive
  if [ "$run" = after:8776 ]; then export GAME_PATH=through-wild-eyes-visual-overhaul; fi
  for QUALITY in low medium high ultra
  do
    export QUALITY VIEWS="third first ground canopy aerial fox" SAMPLES=5
    if [ "$QUALITY" = high ] || [ "$QUALITY" = ultra ]; then export VIEWS=third SAMPLES=3; fi
    node "$T/vegetation.cjs" "${run%:*}" || exit 1
  done
done
python3 "$T/compare-visual-overhaul.py" "$SHOTS"
```

Screenshots use fixed clock, seeds, player position and camera at 960 × 600 CSS px, with DPR 0.64 on Low and 1 elsewhere. Counts include all render passes. One warm-up precedes the timed renders with one-pixel readback. GL elapsed time includes synchronisation between samples. GPU process CPU cores also include warm-up and capture. Neither figure measures device utilisation. Heap includes live and uncollected JavaScript allocations. Boot time includes resource loads, initialisation and the first observed started flag. It is a single localhost sample. Do not compare as a network SLA. The wildlife performance test separately samples 31 animation intervals in a live Low world.

Targets iPad mini 4; physical-device testing pending. Before a release, repeat the matched route in WebKit and on iPadOS 15.8.x Safari and Android, including a 15-minute thermal run, actual GPU utilisation, peak resident and GPU memory, frame pacing, sustained 30 FPS on mobile and 60 FPS on capable hardware, landscape and portrait, simultaneous gestures, keyboard and menus, installed and browser offline reopening, update across two tabs and save restoration. Inspect perches, shadows, pop-in, branch contact and all wildlife in motion. Retain the previous production path until those visual and performance checks pass.

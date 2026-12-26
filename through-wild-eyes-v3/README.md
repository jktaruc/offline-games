# Through Wild Eyes: v3 build (preview)

> This build runs on the **Parramatta Park v3** world. A separate Through Wild Eyes build on the V2 world, by Codex, is
> published at [`../through-wild-eyes/`](../through-wild-eyes/). The two use different save keys
> (`twe-v3-save` vs `through-wild-eyes.v1`) and different offline caches, so they never interfere.

Fly Parramatta Park as a **sulphur-crested cockatoo** or a **grey-headed flying-fox**. This is Ronin Lab's open-world
wildlife game, built on the Parramatta Park v3 recreation. This preview is the Phase 1 movement benchmark: both animals
are playable in Free Roam, and there is a Flight Lab test course.

Play: https://jktaruc.github.io/offline-games/through-wild-eyes-v3/
Phone benchmark: add `?bench=1&autostart=1` to the address.

## Design documents

All are in `docs/`:

- GAME_DESIGN_DOCUMENT
- SPECIES_DESIGN
- MOVEMENT_ARCHITECTURE
- WILDLIFE_SIMULATION
- ASSET_MANIFEST
- MOBILE_PERFORMANCE_BUDGET
- DEVELOPMENT_ROADMAP

## Layout

| Path | Contents |
|---|---|
| `js/game.js` | Game: modes, species switching, time and weather, saving, benchmark |
| `js/species.js` | Data-driven species definitions |
| `js/movement.js` | Shared movement components and the `Animal` controller |
| `js/sites.js` | Branch perch and hang sites and trunk radii, taken from the trees' bark geometry |
| `js/camera.js`, `js/input.js`, `js/hud.js` | Cameras, input, HUD |
| `js/save.js`, `js/sound.js` | Saves, synthesised animal sounds |
| `js/ambient.js`, `js/lab.js` | Flying-fox camp and AI cockatoo flock; Flight Lab |
| `js/ducks.js`, `js/ibises.js`, `js/possums.js`, `js/dragons.js`, `js/kookaburras.js` | AI ducks, ibis, possums and water dragons; the kookaburra family, its neighbour, nest candidates and the prey it hunts |
| `js/models/` | Cockatoo (ported from Codex's prototype), and original models for the flying-fox, duck, ibis, possum, water dragon and kookaburra |

The world itself is imported from `../parramatta-park-v3/js/park.js`; it is not copied.

## Build and test

From the repository root:

```
python3 tools/twe/finalize.py      # stamps the build id, writes manifest.json for the offline cache
python3 tests/through-wild-eyes-v3/test_twe.py --browser chromium [--chrome /path/to/chrome]
```

Saves use `localStorage['twe-v3-save']` (versioned, with migrations). The Parramatta Park explorer's saves are never
touched.

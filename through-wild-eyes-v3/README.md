# Through Wild Eyes (preview)

Fly Parramatta Park as a **sulphur-crested cockatoo** or a **grey-headed flying-fox**. This is Ronin Lab's open-world
wildlife game, built on the Parramatta Park v3 recreation. This preview is the Phase 1 movement benchmark: both animals
are playable in Free Roam, and there is a Flight Lab test course.

Play: https://jktaruc.github.io/offline-games/through-wild-eyes/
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
| `js/models/` | Cockatoo (ported from Codex's prototype) and flying-fox (original) |

The world itself is imported from `../parramatta-park-v3/js/park.js`; it is not copied.

## Build and test

From the repository root:

```
python3 tools/twe/finalize.py      # stamps the build id, writes manifest.json for the offline cache
python3 tests/through-wild-eyes/test_twe.py --browser chromium [--chrome /path/to/chrome]
```

Saves use `localStorage['twe-save']` (versioned, with migrations). The Parramatta Park explorer's saves are never
touched.

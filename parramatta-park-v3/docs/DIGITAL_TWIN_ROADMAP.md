# Parramatta Park v3 — digital twin roadmap

Published preview: `https://jktaruc.github.io/offline-games/parramatta-park-v3/` (separate from `parramatta-park/` and
`parramatta-park-v2/`; neither is modified). Branch: `feature/parramatta-park-v3`.

## Status by phase
| Phase | Scope | State | Quality gate |
|---|---|---|---|
| 0 Research & feasibility | Data audit, licences, source manifest | **Done** (GEOGRAPHIC_DATA_SOURCES, ASSET_MANIFEST) | All datasets have licence and attribution: ✅ |
| 1 Geographic foundation | Metric frame, NSW DEM terrain, OSM paths/buildings, hydro river, shared minimap data | **Slice done**; whole park uses the 5 m DEM plus v1 OSM as context | Landmarks within 10 m of independent coordinates: ✅ (gate 8 m) |
| 2 Architecture | Reference-based OGH and George St Gatehouse | **First pass** | Recognisable without a label: ✅ at V1/V2; detail score 6/10 ❌ (gate 8) |
| 3 Vegetation | Instanced, LOD, wind, impostors, grass, litter, placement exclusions | **First pass** | Realism 4/10 ❌ |
| 4 Paths & details | OSM furniture, fences, kerbs, bridge decks | **Partial** | Only verified objects are added ✅; detail 4/10 ❌ |
| 5 Water & atmosphere | Water plane on hydro polygon, normal animation, Fresnel/env reflections, sun/sky, 5 presets plus live Sydney time, clouds, haze | **First pass** | Plausible for all 5 presets ✅; water realism ❌ |
| 6 Cityscape | CBD footprints extruded from OSM levels (slice only) | **Minimal** | — |
| 7 Exploration | Walk 1.4 m/s, jog 3.2, bike 5.5/8, 1st/3rd person, aerial, camera collision, compass, distance, tap-to-travel, guided tour, photo mode, hide-UI, 12-stamp passport shared with v1, synthesised ambience with 6 sliders | **Done for the slice** | Automated checks ✅ |
| 8 Rendering & mobile | 4 presets, dynamic resolution, instancing, meshopt, SW offline | **Partial** | Device FPS **unmeasured** |
| 9 Loading reliability | Real progress, per-asset timeout plus 3 retries, watchdog, error with Retry / Low quality / 2D map, WebGL2 detection, context-loss recovery, no blocking fonts | **Done** | Failure tests ✅ |
| 10 Vertical slice benchmark | VISUAL_QUALITY_BENCHMARK.md | **Done, gate not met** | ❌ — do not expand yet |
| 11 Automated testing | Playwright Chromium (local) plus Chromium and WebKit (GitHub Actions) | **Done** (26 checks) | See `tests/parramatta-park-v3/results/` |
| 12 Deployment | GitHub Pages under `parramatta-park-v3/` | See the commit message for the deployed SHA | Live URL verified by HTTP fetch |

## Round 2 (19 Dec 2026, approved by the owner: "Ok go")
* Eucalypt generator and textures: vegetation 4 → 6.
* Old Government House reference corrections, gatehouse details, contact shading, GTAO: materials 5 → 6, overall 5 → 6.
* `?bench=1` one-tap device benchmark.
* 1 m LiDAR: not obtainable automatically; manual ELVIS order documented.
* The 8/10 gate is still not met, so no expansion beyond the slice.

## Recommended next steps (awaiting approval of the slice)
1. **Asset pipeline before expansion.** Blender models for OGH and the gatehouse, with baked AO, KTX2 textures and GLB.
   Purpose-built eucalypt assets. Target 8/10 in architecture, vegetation and materials on V1/V2.
2. **Data upgrades:** 1 m LiDAR from ELVIS; written clarification of the NSW Imagery licence (BY vs BY-ND); tree survey or
   deed-poll canopy points for the slice.
3. **Device measurement:** run the PERFORMANCE_BUDGET procedure on a physical iPhone 13 and a desktop GPU before
   expanding content.
4. Then expand area by area: The Crescent and Bath House, then the Dairy precinct, Mays Hill and the sports ovals. Repeat the
   benchmark for each area.

## Reproducing the build
```
python3 tools/v3/build_slice.py     # raw → runtime data (needs data/raw from the fetch workflow)
python3 tools/v3/finalize.py        # manifest, build id, index.html from tools/v3/index.template.html
python3 tests/parramatta-park-v3/test_v3.py --browser chromium
```
Raw data are fetched by `.github/workflows/pp-v3-fetch-data.yml` (`tools/v3/fetch_data*.py`) on the feature branch.

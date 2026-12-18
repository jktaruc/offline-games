# Asset manifest — Parramatta Park v3

All shipped assets, with source, licence and classification. Nothing in the build is a paid, proprietary or scraped asset.

## Code and libraries
| Asset | Source | Licence | Notes |
|---|---|---|---|
| `js/vendor/three-bundle.min.js` | three.js r187 (npm `three@0.187.0`) + GLTFLoader, Sky, MeshoptDecoder, BufferGeometryUtils, bundled with esbuild | MIT (`js/vendor/THREE_LICENSE`) | Single vendored ES module; no CDN dependency, so it works offline |
| Tree geometry generator | ez-tree 1.1.0 by Daniel Greenheck (npm `@dgreenheck/ez-tree`) | MIT | Used offline to generate the meshes; not shipped |
| gltfpack / meshoptimizer | npm `gltfpack` | MIT | Compression: `-cc -km -kn -kv -vtf` (meshopt, keep materials/nodes/UVs, float UVs) |

## 3D models (generated, procedural approximation)
### Eucalypts (round 2) — project's own generator
| File | Habit | Triangles bark + leaves (hi / lo) |
|---|---|---|
| `assets/trees/gum_tall(_lo).glb` | Tall Sydney blue gum / grey gum: clean bole, crown in the upper third | 4,684 + 2,424 / 2,018 + 352 |
| `assets/trees/gum_med(_lo).glb` | Medium gum | 2,612 + 1,136 / 1,138 + 280 |
| `assets/trees/gum_spread(_lo).glb` | Spreading forest red gum (river flats): short bole, crooked limbs | 4,312 + 1,728 / 1,448 + 328 |
Generator: `tools/v3/eucalypt/gen.html` (three.js, runs headless, exported with GLTFExporter and packed with gltfpack). Textures
`assets/trees/tex/leaf_euc.png`, `bark_euc_d.jpg` and `bark_euc_n.jpg` are drawn by `tools/v3/eucalypt/tex.py` (numpy + cairo) and are the project's own work.

### Fig and paperbark (round 1, ez-tree)
| File | Species intent | Generation | Triangles bark + leaves (hi / lo) |
|---|---|---|---|
| `assets/trees/fig(_lo).glb` | Moreton Bay / Port Jackson fig habit: short massive trunk, broad crown | ez-tree, 15 m | 11,680 + 18,000 / 1,476 + 7,440 |
| `assets/trees/paperbark(_lo).glb` | Melaleuca / riparian tree | ez-tree, 11 m | 6,686 + 9,360 / 1,032 + 4,860 |
Impostors (billboards for distant trees) are baked **at runtime** from these meshes, so they always match the near models.

## Textures
| File(s) | Source | Licence |
|---|---|---|
| `assets/tex/{1k,512}/grass_*` | Poly Haven `grass_ground` | CC0 |
| `grass2_*` | Poly Haven `leafy_grass` | CC0 |
| `gravel_*` (compacted paths) | Poly Haven `gravel_ground_01` | CC0 |
| `litter_*` (eucalypt leaf litter) | Poly Haven `dry_decay_leaves` | CC0 |
| `asphalt_*` | Poly Haven `asphalt_02` | CC0 |
| `riverbank_*` | Poly Haven `brown_mud_02` | CC0 |
| `brick_*` | Poly Haven `red_brick_03` | CC0 |
| `plaster_*` | Poly Haven `white_plaster_02` | CC0 |
| `sandstone_*` | Poly Haven `sandstone_blocks_08` | CC0 |
| `roof_slate_*` | Poly Haven `roof_slates_02` | CC0 |
| `timber_*` | Poly Haven `wood_planks` | CC0 |
| `assets/trees/tex/bark_fig_*` | ez-tree package "oak" bark = Poly Haven `bark_brown_02` | CC0 |
| Eucalypt leaf clump + gum bark (round 2) | `tools/v3/eucalypt/tex.py` | Project's own work |
| Leaf cards (fig, melaleuca), ashlar-scored render, louvred shutters, window and noise maps | Drawn procedurally at runtime in this project's own code | Project's own work |

## Data files (see GEOGRAPHIC_DATA_SOURCES.md)
`data/features.json`, `data/park_v1.json` (ODbL); `data/terrain_slice.bin`, `data/terrain_park.bin` (NSW DEM, CC BY 4.0, uint16 cm);
`data/splat_slice.png` (derived from OSM + NSW hydro); `data/ground_park.jpg` (painted from OSM); `data/trees.json` (procedural,
canopy-density guided); `data/landmarks.json` (text from v1).

## Architectural references (viewed, not redistributed)
| Landmark | Reference | Licence | What was taken |
|---|---|---|---|
| Old Government House, NE oblique (round 2) | Wikimedia Commons `File:(1)Old_Government_House_001.jpg` | Free licence — see the Commons file page (not redistributed here) | One window per floor on the side elevation (shutters closed), rear chimney stack, corner downpipes, gravel carriage forecourt, no visible string course |
| Old Government House, east façade | Wikimedia Commons `File:(1)Old_Government_House_001a.jpg` | Free licence — see the Commons file page (not redistributed here) | Bay rhythm (upper 5 / ground 4 + portico), window positions scaled to the 21 m OSM façade, eave height (~7.4 m), shutters, fanlight, portico columns (2 pairs), low hipped roof, pavilion set-back |
| George St Gatehouse, street façade | Wikimedia Commons `File:Tudor_Gatehouse_-_Parramatta_Park,_Parramatta,_NSW_(7822340506).jpg` | Free licence — see the Commons file page (not redistributed here) | Element order (pedestrian arch, carriage arch with oriel, tower, two-storey lodge), materials (red brick, cream dressings and quoins, dark plinth), crenellations, green wrought-iron gates |
| Text facts | Greater Sydney Parklands walking-tour sheets, NSW State Heritage Inventory, Wikipedia (summarised in v1) | — | Dates, architects, uses |

**Deliberate deviations (documented):** the carriage gates are modelled swung open so that the archway can be walked
through. One rear chimney is visible in the oblique reference; the second is assumed by symmetry. Sides and
rears of both buildings are not verified against photographs.

## Audio
All sounds are synthesised at runtime with the Web Audio API: wind, river, city rumble, stylised bird calls and footsteps.
No recordings are used, so there are no licence obligations.

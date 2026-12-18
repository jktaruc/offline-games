# Visual quality benchmark — Phase 10 vertical slice (v3)

> Round 2 (19 Dec 2026) is at the end of this file. Round 1 is kept below it unchanged for comparison.

**Slice:** George Street entrance and gatehouse → the George Street axis path → Old Government House and surrounding
lawns and trees → river viewpoint at the footbridge. Area: x 40–680 m, z −60–460 m (640 × 520 m).

**Method:** fixed camera positions, set to approximate the real-world reference viewpoints, are rendered by the
automated suite (`tests/parramatta-park-v3/test_v3.py`, Chromium with software GL, High preset, 12:48 Sydney time
on 18 Dec 2026). They are compared side by side with openly licensed reference photographs, which are linked here and
not redistributed. Scores are 0–10. Each score cites the evidence it rests on. A score of 8 is the gate for expanding
to the whole park.

| View | Render | Reference |
|---|---|---|
| V1 George St at O'Connell St, facing the gatehouse | ![](benchmark/v1_gatehouse_from_george_st.jpg) | [Commons: Tudor Gatehouse (7822340506)](https://commons.wikimedia.org/wiki/File:Tudor_Gatehouse_-_Parramatta_Park,_Parramatta,_NSW_(7822340506).jpg) |
| V2 Old Government House from the carriage loop | ![](benchmark/v2_ogh_front.jpg) | [Commons: (1)Old Government House 001a](https://commons.wikimedia.org/wiki/File:(1)Old_Government_House_001a.jpg) |
| V3 George St axis path, facing the house | ![](benchmark/v3_george_axis_path.jpg) | No licensed match found yet (*gap*) |
| V4 River near the footbridge | ![](benchmark/v4_river_footbridge.jpg) | No licensed match found yet (*gap*) |
| Lighting presets | ![](benchmark/morning_axis.jpg) ![](benchmark/golden_hour_axis.jpg) ![](benchmark/night_ogh.jpg) | — |

## Scores

| Category | Score | Evidence | Main gap |
|---|---|---|---|
| Geographic accuracy | **7** | Paths, footprints, river and park boundary come from OSM and NSW hydrography in a metric frame. The gatehouse is within about 8 m of an independent waymark coordinate. The house faces 106°, against 104.5° to the gate (GEOGRAPHIC_DATA_SOURCES §Accuracy). Tap-to-travel and the minimap use the same data | Tree positions are procedural. Street furniture positions come from OSM only, so OSM's gaps are inherited |
| Terrain accuracy | **6** | NSW 5 m DEM resampled to 2 m. The OGH hill, river banks and The Crescent come out of the data (V2/V3 slopes). Water level is set from the DEM median (4.45 m AHD) | No 1 m LiDAR (export failed). The 5 m source smooths banks and kerbs. The river bed is invented |
| Architectural resemblance | **6** | V1: element order, tower with crenellations, Tudor arch, oriel, quoins and colours match the reference; it reads as the Tudor gatehouse without a label. V2: 5/4 bay rhythm, shutters, portico with fanlight, low hipped roof, set-back pavilions match; it reads as OGH | Mouldings are simplified to boxes, with no carved detail on the gatehouse parapet. Window joinery is basic. Hidden sides are guessed. There are no chimneys on the house and no chimney pots on the lodge |
| Vegetation realism | **4** | Instanced eucalypt, fig and paperbark forms with 3-level LOD, wind and runtime impostors. Trees are kept off paths, buildings, the river and the documented vista | Crowns are too uniform and too green, and read as generic trees rather than Sydney gums. Leaf cards are visible up close. There is no bark peeling, mistletoe or understorey. Grass blades are sparse |
| Material quality | **5** | CC0 PBR maps on ground, brick, sandstone and slate. Scored ashlar render on OGH. The splat blends asphalt, gravel, litter and mud | No baked AO, so buildings look clean and new. CBD buildings are flat extrusions. The brick scale on the tower is a little coarse |
| Lighting realism | **6** | Sun position is computed for Parramatta and the date. Sky-based environment lighting, neutral tone mapping and shadows. Morning, midday, golden hour, dusk and night all render plausibly (images above) | No ambient occlusion and no contact shadows under trees. Night is flat with no lit windows or lamps, because none are verified |
| Environmental detail | **4** | Benches, bins, BBQs, info boards, fences, kerbs and bridge railings at OSM positions. People, ibis and ducks | No signage text, bollards, line marking or lamp posts (not verified). The water surface is plain. There is little ground clutter |
| Overall visual coherence | **5** | One lighting model and one data frame. The two landmarks are recognisable at the reference viewpoints | Overall it still reads as a good stylised game, not a photoreal twin |

**Result: the 8/10 gate is NOT met in any major category.** Following the brief, the full-park reconstruction should
**not** be expanded yet. The geographic and data pipeline is sound. The asset pipeline (architecture detail, vegetation,
materials) is what needs the next investment.

## What would raise each score (in order of value per effort)
1. **Vegetation 4 → 7:** replace ez-tree eucalypts with purpose-built gum assets (Blender, or a photoscanned CC0/CC-BY eucalypt set) with grey-green pendulous foliage and peeling bark. Add a field survey or the deed-poll canopy points for real positions.
2. **Architecture 6 → 8:** model OGH and the gatehouse in Blender from multiple reference angles, with real mouldings, cornices, chimneys and joinery. Bake AO and export GLB with KTX2 textures.
3. **Terrain 6 → 8:** obtain the 1 m LiDAR DEM from ELVIS and add kerbs and path cross-falls from the point cloud.
4. **Materials and lighting 5–6 → 7–8:** baked AO for static meshes, SSAO on High/Ultra, a water shader with reflections of the banks, and wet edges.
5. **Reference coverage:** capture or licence photographs for V3 and V4 so those views can be scored at all.

Iteration log (three-attempt rule): the tree foliage needed 3 iterations (dark maple-like → lighter → own eucalypt leaf
cards plus a packer fix). Lighting needed 2 (AgX was washed out, then neutral tone mapping). Water needed 2 and stays at
"acceptable". None of these was pushed past three attempts.


---

# Round 2 — asset-pipeline improvements (19 Dec 2026)

**What changed**
* **Eucalypts:** a new generator written for this project (`tools/v3/eucalypt/`) replaces ez-tree for all gums. It produces sympodial forked limbs, gravitropic curvature, pipe-model radii and drooping leaf clumps at branch tips, which leave sky gaps in the crown. It uses an original pendulous lanceolate leaf-card texture and smooth patchy "gum" bark. There are three habits: tall Sydney blue/grey gum, medium gum, and a spreading forest red gum on the river flats. Three iterations were used (the three-iteration rule). Gum GLBs are now 26–83 kB, down from 112–209 kB.
* **Old Government House** was corrected from a second reference (oblique NE view, Commons `(1)Old_Government_House_001.jpg`). Each side wall now has one window per floor with closed shutters, the north ground-floor front windows have closed shutters, a rear chimney stack is added, downpipes are added, the unseen string course is removed, and a gravel carriage forecourt is added.
* **George St Gatehouse:** label (hood) moulds over the windows, and chimney pots.
* **Shading:** contact shading in the landmark materials (darker within about 1 m of the ground and under soffits) and crown self-shading on foliage, on all presets. GTAO screen-space AO on High and Ultra.
* **City buildings:** five masonry/glazing variants replace the single pale-blue façade.

| View | Round 2 render |
|---|---|
| V1 gatehouse from George St | ![](benchmark/r2_v1_gatehouse.jpg) |
| V2 Old Government House front | ![](benchmark/r2_v2_ogh_front.jpg) |
| V2b oblique (compare Commons `(1)Old_Government_House_001.jpg`) | ![](benchmark/r2_ogh_oblique.jpg) |
| V3 axis path, golden hour | ![](benchmark/r2_v3_axis_golden.jpg) |
| V4 river and footbridge | ![](benchmark/r2_v4_river_footbridge.jpg) |
| Eucalypt habits (tall, medium, spreading) | ![](benchmark/r2_eucalypt_species.jpg) |

| Category | R1 | R2 | Evidence for change |
|---|---|---|---|
| Geographic accuracy | 7 | **7** | Unchanged data |
| Terrain accuracy | 6 | **6** | 1 m LiDAR still not obtained (ELVIS needs a manual order; see GEOGRAPHIC_DATA_SOURCES) |
| Architectural resemblance | 6 | **6** | OGH side elevation and shutters now match the oblique reference, and both buildings gained details. Mouldings are still box-based and there's no carved detail, so the score doesn't move a full point |
| Vegetation realism | 4 | **6** | Crowns now have eucalypt structure: forked limbs, clumped drooping foliage, sky gaps, pale smooth trunks (V2b, V3, V4). Still missing: species-accurate positions, understorey, bark peeling, and leaf cards visible within a few metres |
| Material quality | 5 | **6** | Contact shading removes the "floating clean box" look at wall bases and eaves; GTAO on High/Ultra |
| Lighting realism | 6 | **6** | Unchanged model; AO helps material reading rather than lighting |
| Environmental detail | 4 | **4** | Forecourt added; otherwise unchanged |
| Overall visual coherence | 5 | **6** | Vegetation and buildings now share a consistent level of finish |

**Result: the 8/10 gate is still not met.** The biggest remaining gaps, in order:
1. Hand-modelled (Blender) landmark meshes with real mouldings and baked AO.
2. 1 m LiDAR terrain.
3. Surveyed tree positions and species.
4. A better water shader.
5. Device performance numbers. These now take one tap: `?bench=1` (see PERFORMANCE_BUDGET).

# Entrance corridor | visual evidence

## Protocol

Match façade and horizon from the public street, path verge, House drive and river. Document offsets when the photographer’s exact position or focal length is unknown. Hide labels and UI. Use fixed camera URLs, a 16:9 viewport and the same daylight preset for regressions. Compare silhouettes and spacing before surface detail. Photograph links and licence notes are in the [asset manifest](ASSET_MANIFEST.md).

Rate each category 0–10 only where evidence exists. Zero means absent, 5 means broadly comparable with obvious differences, 8 requires a close match from multiple views, 10 requires independent validation. Leave unsupported categories unscored. Geographic checks need independent distances, terrain needs surveyed controls. Include architectural resemblance, vegetation realism, material quality, lighting realism, environmental detail and overall visual coherence. No expansion until approval and 8+ across major categories.

## Result — hold expansion

The pilot demonstrates identifiable façade features. It does **not** pass the 8/10 gate. The observations below are developer estimates from the linked evidence, not an independent visitor recognition study. The 960 × 540 High frames use 60° vertical FOV at eye height 1.65 m. Photo IDs link through the [reference register](ASSET_MANIFEST.md#reference-photographs-and-heritage-checks). The v1 [baseline](park-preview/v1.jpg) uses its own default camera.

|Camera link|Local x, z → aim x, z and pitch|Comparison|
|---|---|---|
|[Street](https://jktaruc.github.io/offline-games/parramatta-park-v2/?view=gate)|501, 312.2 → 480, 307.5, −0.205 rad|G1–G3. Approximate cross-street view, about 13 m from G2 metadata. Tower and bay align visually, east wing looks too long.|
|[Path](https://jktaruc.github.io/offline-games/parramatta-park-v2/?view=path)|379, 294.6 → 244, 273, −0.03|H3 and R1. Open view towards the House. Different path position, lamp and canopy distribution unverified.|
|[House](https://jktaruc.github.io/offline-games/parramatta-park-v2/?view=house)|248, 232 → 218, 238, −0.106|H1–H3. Right-hand oblique looking across the portico. Reference shows more of the return and roof.|
|[River](https://jktaruc.github.io/offline-games/parramatta-park-v2/?view=river)|222.65, 98 → 115, 61, 0.02|R1. Noller deck view looking west-northwest. Compare water and banks only, not the exact station.|

## Rebenchmark after the asset pipeline change

**Hold at the four views.** The old and new Chromium High frames use the same lenses, local horizontal stations, look angles and daylight mode. The eye now follows the replacement terrain, so the horizon and visible roof area change. The camera links above open the current preview. Select either column for a full-size render.

|Station|First pilot, f092fab|Updated pilot|
|---|---|---|
|George Street, G1–G3|![First gate](park-preview/first/gate.jpg)|![Updated gate](park-preview/gate.jpg)|
|Uphill approach, H3 and R1|![First path](park-preview/first/path.jpg)|![Updated path](park-preview/path.jpg)|
|Old Government House, H1–H3|![First house](park-preview/first/house.jpg)|![Updated house](park-preview/house.jpg)|
|Noller Footbridge, R1|![First river](park-preview/first/river.jpg)|![Updated river](park-preview/river.jpg)|

|Criterion|First → current / 10|Reasons for the current assessment|
|---|---|---|
|Geographic accuracy|Unscored|OSM alignment and 64 planting clearances were checked. Independent landmark distances and a control network are still missing.|
|Terrain accuracy|Unscored|The uphill sightline and river bank change with the [GA patch](GEOGRAPHIC_DATA_SOURCES.md#transformation-and-cross-check). Centred RMS disagreement with NSW drops from 2.115 to 0.718 m. A maximum absolute difference of 4.369 m and no survey control preclude a site score.|
|Architectural resemblance|7 → 7|The G1 oriel and turret and H2 portico are readable. The front steps now meet the slope. H1 shows more subtle eaves and window depth. G3 shows visible differences in the side wing.|
|Vegetation realism|4 → 6|The path shows tapered stems, off-centre forks and a clearer open lawn as in H3. The river shows R1’s irregular reflected canopy. Flat leaf sprays still show from below on mobile, and the same distant crown recurs along the ridge.|
|Material quality|5 → 6|The paving at G1 and the approach no longer show periodic black cracks. Grass has more colour variation. House plaster is still too clean and the path edges look soft compared with R1.|
|Lighting realism|5 → 5|Compare H1’s portico shade and the G1 recesses. Local contact darkening and tree shadows are visible. Crowns lack directional translucency, shadow shapes can look solid, and Medium uses a static projection.|
|Environmental detail|4 → 5|The near trunks have basal flare, ground litter and tufts on High. The street in G2 still has more gate hardware, road paint and furniture. The single near bank view falls short of R1’s layered understory.|
|Overall visual coherence|5 → 6|The approach now leads visibly uphill to the House and the Noller waterline reflects the flanking trees. Clipped grass edges, repeated tree profiles and a bright transition to legacy scenery across the river limit realism.|

Mobile evidence at 390 × 844 on Medium includes the [WebKit entry](park-preview/entry-webkit.jpg), [WebKit view](park-preview/path-webkit.jpg) and [Chromium view](park-preview/path-chromium.jpg). The two saved stamps are test fixtures. See [timings and hardware limits](PERFORMANCE_BUDGET.md). Browser emulation cannot validate an iPhone.

The three changes reviewed in this round were the new bake and relief, slope joins and projected canopy shading, and a grazing-angle foliage correction. The final camera test waits for all ten High images and the first shadow update. On repeat, the largest per-channel mean absolute difference was 0/255 for each station. This establishes repeatability. It does not establish a photographic match. Stop procedural refinement here. The next useful comparison needs measured planting heights, multi-angle authored branches and independent elevation control inside the same corridor.

## First pilot assessment, retained for comparison

|Category|Score / 10|Evidence and limitation|
|---|---:|---|
|Geographic accuracy|Unscored|The OSM registration and 3,125.66 m circuit are internal checks. Independent gate, house and river distances are missing.|
|Terrain accuracy|Unscored|Grid at the House reads 15.4 m versus roughly 8.2 m at the gate. No control, reliable native resolution or AHD tie.|
|Architectural resemblance|7|G1/G3 show both passages, asymmetric turret and oriel now visible. H1/H2 match five bays, shutters, fanlight and column grouping. Window heads, stone tracery and roof depth remain simplified.|
|Vegetation realism|4|H3 and R1 show irregular mature crowns and sparsely branching trunks. Pilot crowns expose intersecting leaf cards and repeated forks. Only one mapped tree anchor in this corridor.|
|Material quality|5|G1 and the street frame show brick and pale dressings. Repeated asphalt cracks, flat House render and limited weathering are conspicuous close up.|
|Lighting realism|5|Compare H1/H3 shadows and G1 shaded masonry. Eave shadows and dappled light appear in the pilot. Ground bounce, exposure and sky are approximations.|
|Environmental detail|4|G2 has road paint, bollard and detailed gates. The pilot includes ironwork, benches and rails but lacks several of those details. R1 banks are less regular.|
|Overall visual coherence|5|The same corridor, material scale and sun connect the four frames. Legacy figures, smooth lawns, shoreline facets and distant simple buildings interrupt the effect.|

**First pilot history.** Initial reconstruction exposed washed-out materials and visibly solid crowns. The second pass corrected texture uploads, exposure, masking and framing. The third added alpha-aware shadows, tower details, bank planting and local reflections. This led to the pipeline review above.

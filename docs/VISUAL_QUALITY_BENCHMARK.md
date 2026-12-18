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

![George Street](park-preview/gate.jpg)
![Path](park-preview/path.jpg)
![Old Government House](park-preview/house.jpg)
![Parramatta River](park-preview/river.jpg)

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

**Three passes.** Initial reconstruction exposed washed-out materials and visibly solid crowns. The second pass corrected texture uploads, exposure, masking and framing. The third added alpha-aware shadows, tower details, bank planting and local reflections. Stop here. Next improve the pipeline through surveyed terrain and planting control, dimensioned façade elevations and authored tree assets with validated impostors. Re-test the same cameras before any wider build.

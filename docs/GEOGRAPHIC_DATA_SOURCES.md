# Parramatta Park geographic data register

Reviewed 18 December 2026. This register distinguishes the preview inputs from possible upgrades. The mapped positions below are **geographic data derived**. No independent ground survey, independently verified elevations, site photogrammetry or tree census was available for this release. Building elevations and ornament are **reference-based reconstruction**. All unmeasured details, including tree arrangements outside the mapped points, are **procedural approximation**. See [asset register](ASSET_MANIFEST.md) for visual sources.

## Frame and reproducibility

One local unit represents one metre. East is +X, height +Y, geographic north −Z. The v1 origin is 150.995° E, 33.810° S. To align new OSM WGS84 coordinates with v1 we use:

```
x = round(92500 * (longitude - 150.995), 1)
z = round(111000 * (-33.810 - latitude), 1)
```

This is a local linear approximation inferred from matching vertices, with sub-metre scale effects across the slice. For example, the first point of way 214519091 (150.9972387, −33.8119515) gives (207.1, 216.6), also in the old extract. These are **storage increments**, independent of mapping error. The axes do not imply millimetre-level registration to MGA grid north. For survey integration, record the acquisition epoch and source CRS, transform all layers together via GDA2020 / MGA zone 56 (EPSG:7856), correct grid convergence and compare control points. Record heights separately against a verified AHD datum.

### OSM base

The [v1 input](https://github.com/jktaruc/offline-games/blob/3925e24e3c07f65158237229cd4145d2764d7858/parramatta-park/index.html) and live v1 were byte-identical (SHA-256 `6240ab2ec24e9a5af04d3b53793c327b64a140384b46db3bf4ac887eb6f034b1`). Its embedded `const D=` object supplies the following geographic layers. Extract it with a JSON decoder starting after that declaration. Source OSM snapshot date, feature IDs, positional accuracy, completeness, simplification and tag fallbacks were not recorded in v1.

| Layer | Measured content | Limits on reuse |
| --- | --- | --- |
| park, surfaces | 5 rings, 6 surface polygons | Visual extents only. No cadastral or heritage boundary claim. |
| roads, ring, tracks | 500 road/path records, 217 circuit vertices, 32 track polylines | Closed circuit is 3,125.66 m in plan by summing consecutive segments. This checks scale only. Widths and markings require independent evidence. |
| water, river, creek, bridges | 4 water rings, 65 river vertices, 45 creek vertices, 12 bridge records | Static footprints, axes and spans. Tides, creek width, water level and deck heights remain estimates. |
| buildings | 169 footprint and height records | Incomplete for landmarks. No reliable height provenance. |
| lm, trees | 12 interpretive passport anchors, 5 candidate tree points | Gameplay anchors include radii, not surveyed centroids. The tree sample cannot determine canopy density. |

### OSM detail

[OSM API map extract](https://api.openstreetmap.org/api/0.6/map?bbox=150.9967,-33.8131,151.0007,-33.8104) returned XML (HTTP 200). The project selection has 30 ways and 19 tagged nodes, with object IDs, versions, selected descriptive tags and local points at 0.1 m increments. Re-fetching the box returns current data. Use each stored type, ID and version for a historic lookup, e.g. [gatehouse v6](https://www.openstreetmap.org/way/925449560/history/6). OSM ways reference nodes which can move independently. Keep the selected coordinates for repeatability.

* Old Government House is way 214519085 v8, with porch roof 1119527206 v1 and side buildings 214519091 v5 and 214519092 v6. The eastern porch projects toward +X and +Z. Grass polygons 1119527209, 1119527211–13, garden 1119532638 and fence 1119527210 give landscape context.
* George Street Gatehouse is 925449560 v6. The paved passage 1523349268 runs from (477.9, 309.3) to (482.9, 310.6). Keep this opening clear. The compacted pedestrian area 925449559 and walk 1119532247 are distinct from asphalt cycleways 39338848 and 282042997.
* Node 8386386964 at (428.9, 291.4) carries both tree and monument tags. It is the only mapped tree in this query. Benches, an entrance bollard and information points are also present. Inclusion in the extract does not guarantee all objects are rendered.
* A separate check of [Noller Footbridge](https://www.openstreetmap.org/way/128407317) in the same response gives a concrete footway tagged 2 m wide with bicycle dismount. The first v1 bridge record uses 3 m. Review that discrepancy on site before relying on either value.

Both vector extracts are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Retain visible credit and licence link. Redistribute the transformed databases under ODbL, including machine-readable access to the corresponding data when publishing produced works. Keep unrelated art and code licences separate. No OSM raster tiles or proprietary maps were harvested.

### Legacy elevation

v1 attributes its `grid=atob(...)` to [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/). It has 385 × 513 unsigned samples, row-major from (−640, −960) at 4 m spacing. Decode as `(byte − 12) / 5` metres, range −2 to 43.2 m, then interpolate within each triangle. At (220, 236) the old sample is 15.4 m. These are scene elevations. Neither the grid spacing nor 0.2 m quantisation establishes original resolution or accuracy.

Mapzen is a composite. Its [source list](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md) describes a 5 m Australian input in selected regions outside NSW and global alternatives. The source tile IDs, date, native resolution, vertical offsets, interpolation and possible water edits for this grid cannot be recovered from v1. Do not describe it as Sydney LiDAR. Retain [provider credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), including “Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017” and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. The AWS registry points to provider terms, with no blanket licence for every input. Component-level redistribution verification remains unresolved for this inherited grid. Replace it with documented tiles before certifying the terrain.

## Additional sources reviewed

The following observations concern public metadata and access paths. A download listing does not confirm an individual park tile. Unknown accuracy must remain unscored until checked against independent records.

| Source and availability | Resolution, accuracy and licence decision |
| --- | --- |
| NSW Spatial Services [bare-earth DEM](https://data.nsw.gov.au/data/dataset/nsw-foundation-spatial-data-framework-elevation-and-depth-digital-elevation-model) and [point cloud](https://data.nsw.gov.au/data/dataset/nsw-foundation-spatial-data-framework-elevation-and-depth-point-cloud) | Data.NSW records returned successfully. LiDAR DEMs 1 or 2 m, photogrammetric grids 5 m. Not hydrologically enforced. Point density and accuracy vary. Catalogue marks CC BY, with product documentation. Obtain, verify and credit the actual survey release before redistribution. |
| Geoscience Australia [national ELVIS platform](https://www.ga.gov.au/scientific-topics/national-location-information/elvis-elevation-information-system) and [download interface](https://elevation.fsdf.org.au/) | Both reachable. Multi-provider point clouds, surface and elevation grids, some building and canopy height products. Most CC BY, exact tile terms and Parramatta coverage unconfirmed. The separate [data.gov.au search](https://data.gov.au/data/api/3/action/package_search?q=elevation) returned HTTP 403 here. |
| [Greater Sydney canopy 2022](https://data.nsw.gov.au/data/dataset/greater-sydney-region-tree-canopy-2022), [2024/25](https://data.nsw.gov.au/data/dataset/greater-sydney-region-tree-canopy-202425) and [2022 mesh blocks](https://data.nsw.gov.au/data/dataset/urban-tree-canopy-cover-for-greater-sydney-2022) | Vegetation over 3 m counts as canopy. 2022 detailed product needs an approved deed. 2024/25 lists point-scale ZIPs under CC BY-NC-ND 4.0. Exclude adapted distribution. Public 2022 GDA94/GDA2020 mesh-block ZIPs are CC BY, usable for aggregate cover checks only. No stem accuracy inferred. |
| [NSW Imagery](https://data.nsw.gov.au/data/dataset/nsw-imagery), [live service description](https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer?f=json), [town imagery](https://data.nsw.gov.au/data/dataset/nsw-foundation-spatial-data-framework-imagery-town-aerial-imagery) | Catalogue CC BY. MapServer returned mixed resolution, multi-date imagery with external copyright credits. No specific capture licensed for offline repackaging was established. The 10 cm regional town product does not demonstrate Sydney coverage. No aerial textures used. |
| Greater Sydney Parklands [park guide](https://www.greatersydneyparklands.nsw.gov.au/visit/parramatta-park), [official map](https://www.greatersydneyparklands.nsw.gov.au/map) and [copyright terms](https://www.greatersydneyparklands.nsw.gov.au/copyright) | Guide and map shell accessible. Visitor orientation and heritage context only. No geometric accuracy statement or vector download verified. Department material generally CC BY 4.0 with exclusions including third-party maps, plans and photographs. Do not redistribute the basemap. |

## Next survey check

Request one ELVIS tile covering the gate, hill and bank. Record the acquisition, bounds, native CRS, vertical datum, point classes, uncertainty, download link, checksum and exact licence notice. Where [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) applies, redistribution with adaptation requires retained credits, licence link and change notice. Compare bare-earth heights along the approach and at surveyed controls before replacing the remaining background grid. Check the bridge separately because a bare-earth DEM removes structures. Derive crown envelopes from classified returns only if those returns are licensed for adaptation. Keep paths, open fields and lawns masked. No verified ready-to-use textured photogrammetry mesh for these landmarks was established by this research.

## Preview distribution

The ODbL extracts are [park.json](../parramatta-park-v2/park.json) (legacy vectors) and [outlines.json](../parramatta-park-v2/outlines.json) (detail). The v1 height bytes remain in [terrain.bin](../parramatta-park-v2/terrain.bin). The approach now uses the relief patch below. Noller deck width changes to 2 m in memory. Water height and deck interpolation remain visual estimates. Tree node 8386386964 is used as a position only. New façades use fitted local axes, rather than extruding whole polygons including the porch or closing the gate passage. The two small through openings, fence gates and clearances should be inspected in person before using the scene for access planning.

Concurrent feature-branch research at cd855a7 also obtained an [NSW 5 m elevation export](https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_5M_Elevation/ImageServer), a 2022 percent-canopy render and hydrographic extracts. The elevation metadata identifies stereo imagery and DFSI 2019. A 2 m output sample step would oversample the native 5 m posts. Exact export terms and local control remain unconfirmed. No raw research files, fetch workflow, hydrographic exports, area-average canopy rasters or other contributor's textures from those commits are included in the Pages pilot.

## Geoscience Australia pilot DEM

© Commonwealth of Australia (Geoscience Australia) 2015 (DEM), 2025 (service). [Digital Elevation Model (DEM) of Australia derived from LiDAR 5 Metre Grid](https://doi.org/10.26186/89644), distributed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The licence allows adaptation and redistribution with attribution, link and description of changes. The [1.0.0 service notice](https://services.ga.gov.au/gis/services/DEM_LiDAR_5m_2025/MapServer/WCSServer?SERVICE=WCS&REQUEST=GetCapabilities&VERSION=1.0.0) credits 2015. The [2.0.1 notice](https://services.ga.gov.au/gis/services/DEM_LiDAR_5m_2025/MapServer/WCSServer?request=GetCapabilities&service=WCS) credits 2025. Both specify CC BY 4.0 and no fees. The [catalogue XML](https://ecat.ga.gov.au/geonetwork/srv/api/records/22be4b55-2465-4320-e053-10a3070a5236/formatters/xml) gives publication in 2015, revisions in 2018 and 2019, and a 19 February 2025 WCS edition. Neither date identifies a recent flight over the park.

The national product combines surveys from 2001–2015, aggregating 1 m terrain to a nominal 5 m grid using neighbourhood means. The original survey specifications generally target 0.30 m vertical and 0.80 m horizontal at 95% confidence. No independent local accuracy test, flight date or site vertical datum was found in the service record. Do not assign those tolerances directly to a rendered mesh. Decks, water levels and changes since acquisition require separate treatment.

On 18 December 2026 the native geographic grid was read via WCS 2.0.1 DescribeCoverage and a pilot crop requested over WCS 1.0.0, EPSG:4283. The [source record](../parramatta-park-v2/tools/dem.json) includes the exact WCS URL, returned transform, SHA-256 hashes and sample heights. The GeoTIFF contains 134 × 98 samples. Longitude and latitude in GDA94 are aligned numerically to the legacy origin without epoch correction. The grid centres are about 5.09 m east and 5.73 m south apart. Values at local (220,236), (480,305) and (224,98) interpolate to 20.26, 9.42 and 4.28 m before scene alignment.

### Transformation and cross-check

[Terrain builder](../parramatta-park-v2/tools/terrain.py) resamples bilinearly to the existing 4 m triangle vertices. [relief.bin](../parramatta-park-v2/relief.bin) has 129 × 97 little-endian signed 16-bit centimetre samples, starting at x=64, z=0, rows south. The 4 m spacing adds no source detail. Both camera height and terrain use the same triangle interpolation. The new surface takes full weight up to 47 m from the corridor centreline, fading to the legacy surface by 91 m, with a further 36 m taper at the patch limits. Boundary samples match the old mesh.

The local vertical offset of −4.68 m places the DEM river sample near the existing water plane at −0.40 m. Inside the OSM river polygon the mesh is lowered for rendering. Adjacent dry ground has a −0.22 m floor. This defines a display shoreline. It gives no measured bed depths, flood levels or bridge geometry. The two DEM samples at the deck ends are 5.90 and 5.55 m. The existing raised deck rule remains an estimate. The low portico riser extends into the slope to close a gap.

Test 1,507 original GA cell centres whose four surrounding game vertices are inland, more than 8 m from the bank and fully weighted to the patch. Restore 4.68 m to both scene versions before comparison. In metres, the following values are reproducible with the two source GeoTIFFs.

| Comparison surface | Earlier RMS | Current RMS | Earlier max absolute | Current max absolute |
|---|---:|---:|---:|---:|
|GA source grid|3.434|0.097|11.135|0.770|
|NSW 5 m stereo elevation|3.199|0.752|9.621|4.369|

The GA comparison quantifies transfer error only. Against the second product the new mean difference is −0.223 m and the 95th percentile absolute difference is 1.756 m. Removing each version’s mean bias gives centred RMS of 2.115 m previously and 0.718 m now. The improvement persists when the uncertain constant offset is removed. Acquisition dates, datum, surface classification, spatial alignment and possible shared inputs limit interpretation. Absolute site accuracy remains unknown.

For the optional cross-check, use the original NSW [export request generator](https://github.com/jktaruc/offline-games/blob/3df941a287b688c0b0ee3a88ecc1f1d6945fb5ae/tools/v2/fetch_data.py) and the research branch’s `dem_slice.tif`. The returned GeoTIFF has a different footprint from its requested box. Read EPSG:4326 pixel centres from the embedded tiepoint and scale (about 2.00 × 2.40 m in this frame) when interpolating to the GA centres. The nominal 2 m entry in its sidecar would shift samples by up to about 52 m. The published preview contains no NSW comparison pixels.

### Planting reference

Reviewed the [NSW Imagery export service](https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/export) over the pilot, local x=120–540 and z=30–360, EPSG:3857 output at 1260 × 990 displayed pixels. The 0.33 m display step conveys no guaranteed capture resolution. © Department of Customer Service 2020. The mixed-date service also credits AAM, Jacobs Group Ausimage and LANDSAT. The [catalogue](https://data.nsw.gov.au/data/dataset/nsw-imagery) lists CC BY. Individual frame provenance and redistribution rights remain unresolved. The project uses visual comparison of open lawns, framing trees and riparian groups only. No orthophoto is shipped or used at runtime.

[groves.json](../parramatta-park-v2/groves.json) stores x, z, illustrative form index and scale. The memorial position comes from OSM node 8386386964. The other 63 stems are interpretive placements. Each passes trunk clearance checks against mapped roads and selected detail paths. The mapped memorial is the sole permitted forecourt site. Tree species, crown size, age and alignment are estimates. Only the four-view corridor was reviewed for planting.

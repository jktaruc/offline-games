# Geographic data sources — Parramatta Park v3

Every dataset used by the v3 vertical slice, with origin, resolution, accuracy, licence and how it was obtained.
Raw downloads are fetched reproducibly by `tools/v3/fetch_data*.py` (run on GitHub Actions because the
development sandbox cannot reach these hosts) and processed by `tools/v3/build_slice.py`.

**Coordinate frame (same as v1 and v2):** local metres, `x` = east, `z` = south, origin 150.995° E, 33.81° S,
equirectangular scale `x = Δlon × 111 320 × cos(33.81°)`, `z = −Δlat × 110 950`. One world unit = one metre.
Over the 1.5 km park the projection error against MGA zone 56 is below 0.2 % (under 3 m end to end).
Geographic north is −z; the compass and sun use this frame.

## Datasets in use

| # | Dataset | Publisher | Resolution / accuracy | Licence & attribution | Used for | Status |
|---|---|---|---|---|---|---|
| 1 | OpenStreetMap extract, slice bbox (Overpass API, 2 432 elements, fetched 2026-12-18) | OpenStreetMap contributors | Survey/GPS/imagery tracing; typically 1–5 m in urban parks | ODbL 1.0 — "© OpenStreetMap contributors" shown in HUD, menu and fallback map | Paths and roads (246 ways, surface tags), 53 building footprints, fences, benches, bins, BBQs, info boards, trees (13 nodes), bridge decks | ✅ in build |
| 2 | v1 whole-park OSM extract (`data/park_v1.json`) | OpenStreetMap contributors (via v1) | as above | ODbL 1.0 | Park boundary, roads, river, buildings outside the slice; minimap and 2D fallback map | ✅ reused |
| 3 | NSW 5 m Elevation (`public/NSW_5M_Elevation` ImageServer `exportImage`) | DCS Spatial Services (NSW) | 5 m post spacing. The service describes it as "derived from stereo imagery"; data.nsw describes the 5 m DEM as built from 1 m/2 m LiDAR DEMs plus 5 m photogrammetric DEMs. Vertical accuracy is not stated per tile | CC BY 4.0 — "Elevation © State of NSW (Spatial Services)" | Slice terrain (resampled to 2 m bilinear, 640 × 520 m) and whole-park terrain (5 m, 1.54 × 2.05 km) | ✅ in build |
| 4 | NSW Hydrography (`public/NSW_Hydrography` MapServer, layers 10 HydroArea, 12 HydroArea_Main) | DCS Spatial Services | Topographic 1:25k-class mapping | CC BY 4.0 | River surface polygon (225 vertices) for water, banks, footsteps and the "river not walkable" rule | ✅ in build |
| 5 | Greater Sydney Urban Tree Canopy Cover 2022 (`UHGC/Greater_Syd_Tree_Canopy_Cover_2022` MapServer export) | NSW Dept. Planning, Housing & Infrastructure | % canopy per *modified mesh block* (choropleth), derived from 0.48 m ArborCarbon imagery | data.gov.au lists CC BY 3.0 AU for the service; the methodology report is CC BY 4.0 | Tree **density** guidance only (not positions) | ✅ in build (density only) |
| 6 | Poly Haven textures (12 + 4 sets, 1 k) | Poly Haven | n/a | CC0 | Ground, brick, render, sandstone, slate, timber, asphalt PBR maps | ✅ |
| 7 | Wikimedia Commons reference photographs | Various (see ASSET_MANIFEST) | n/a | CC BY / CC BY-SA — **viewed for reference only, not redistributed** | Proportions, openings, colours of OGH and the gatehouse | reference only |

### Water level
Median DEM value inside the hydrography polygon within the slice is **4.45 m AHD** (5th–25th percentile 4.31–4.68 m).
That median is used as a flat water plane. The DEM records the water surface rather than the river bed, so the bed is
**carved procedurally** 1.6 m below the plane. No bathymetry is available, so bank profiles are approximate.

### Accuracy checks performed
* George St Gatehouse: the published waymark coordinate (S 33° 48.769′, E 151° 00.012′) projects to (481, 313) m. The OSM footprint centroid is (480, 305) m, about 8 m apart.
* Old Government House: the OSM main-block footprint gives a 21.0 m front façade whose outward normal points to a bearing of 106°. The bearing from the house to the gatehouse is 104.5°, consistent with the house facing straight down the George Street axis.
* The portico roof is mapped separately in OSM (6.1 × 1.4 m). Its position matches the reference photograph (7.1–13.2 m along the façade).

## Investigated but not used (yet)

| Source | Finding | Next step |
|---|---|---|
| NSW 1 m LiDAR DEM | Round 1: `public/NSW_Elevation` is a **MapServer** (rendered images, not heights), so `ImageServer/exportImage` fails. Round 2: the old ELVIS index API host (`elvis2018-ga.fmecloud.com`) no longer resolves; the current portal (elevation.fsdf.org.au) is script-driven with no public index endpoint; GA's `DEM_LiDAR_5m_2025` WCS returned HTTP 400 for a GeoTIFF GetCoverage | **Manual step:** order the 1 m DEM tile(s) covering −33.814…−33.809, 150.9956…151.0019 at elevation.fsdf.org.au, drop the GeoTIFF/ASC files into `parramatta-park-v3/data/raw/lidar/`, then run `tools/v3/fetch_data5.py`'s resampler (or ask Claude to integrate them) |
| NSW Imagery basemap (`public/NSW_Imagery`) | Licence is ambiguous: the info sheet says "Creative Commons Attribution 4.0" but links to **BY-ND 4.0**; data portals say "not specified"; includes third-party (AAM, Jacobs) captures | **Not used** for textures. Confirm with Spatial Services before draping it on terrain (a drape is arguably an adaptation, which ND forbids) |
| Greater Sydney individual tree points 2022 | Access requires a Digital Data Deed Poll (councils and government only) | Apply, or do a field survey of slice trees |
| Google Maps / Earth / Street View meshes | Not authorised for reuse | Never scraped |
| Geoscience Australia 5 m DEM | Superseded here by the NSW 5 m product | — |

## Classification of reconstructed content

| Class | Items |
|---|---|
| **Survey / geographic-data derived** | Terrain (NSW DEM); river outline; park boundary; path and road centrelines, widths and surfaces; building footprints and orientation; positions of benches, bins, BBQs, info boards, fences and bridge decks; landmark coordinates; the 13 OSM tree points |
| **Reference-based reconstruction** | Old Government House front façade, portico, roof form, pavilions (photo + OSM footprint); George St Gatehouse street façade, tower, arch, oriel, quoins, gates (photo + OSM footprint) |
| **Procedural approximation** | All other tree positions and species, tree geometry, grass, leaf litter, river bed, hidden façades (sides and rear of OGH, rear of gatehouse), generic building heights (OSM levels × 3.3 m or 3.5 m default), bench/bin/fence styles, people, ibis, ducks, sounds |

The in-game menu states this classification so that invented geometry is never presented as verified data.

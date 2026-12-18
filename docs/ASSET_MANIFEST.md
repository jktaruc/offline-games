# Pilot assets

|Asset family|Source and rights|Classification and limits|
|---|---|---|
|Three.js r128|Local copy from v1, MIT notice retained|Renderer and geometry library. No runtime CDN.|
|Park, landmarks, bridges, waterways, buildings and terrain|[Source and redistribution notes](GEOGRAPHIC_DATA_SOURCES.md)|Geographic data derived. GA LiDAR-derived surface in the pilot, provisional legacy heights outside.|
|Gatehouse and Old Government House|Original Three geometry informed by OSM and photos below|Reference-based reconstruction. Arch profiles, dimensions, finishes and hidden walls are estimates. No verified survey model.|
|Garden fence, paths and seats|OSM traces and nodes, R1 and H3|Geographic anchors, procedural geometry. Widths, tones, seat angles and post spacing approximate.|
|Tree forms, foliage, grass, water, lighting and remaining v1 scenery, runners and wildlife|Project code|Procedural approximation. No species or placement survey.|
|Material maps|[Poly Haven licence](https://polyhaven.com/license), CC0, public JPG downloads checked|Non-local materials used as visual proxies. Redistribution and resizing allowed. No claim that the textures were captured at the site.|

Poly Haven 1k JPEG diffuse maps, resized and encoded as WebP for delivery. Asterisk includes OpenGL normal. Original files follow https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/ID/ID_diff_1k.jpg and ID_nor_gl_1k.jpg.

* [brick_wall_005](https://polyhaven.com/a/brick_wall_005)\* — Dimitrios Savva and Dario Barresi
* [bark_bluegum](https://polyhaven.com/a/bark_bluegum) — Dimitrios Savva
* [roof_slates_02](https://polyhaven.com/a/roof_slates_02)\* — Rob Tuytel
* [asphalt_01](https://polyhaven.com/a/asphalt_01) — Charlotte Baglioni and Dario Barresi
* [plastered_wall_02](https://polyhaven.com/a/plastered_wall_02) — Charlotte Baglioni
* [grass_ground](https://polyhaven.com/a/grass_ground) and [sandy_gravel](https://polyhaven.com/a/sandy_gravel) — Charlotte Baglioni

## Reference photographs and heritage checks

These are comparison sources only. No photographic pixels, texture cut-outs, scans or third-party landmark meshes are included. The links lead to Wikimedia Commons author, original-file and licence details. Existing views establish appearance at the time of capture. They do not establish measured dimensions or current condition.

| ID | View and author | Photo licence | Comparison cues |
| --- | --- | --- | --- |
| G1 | [George Street Gatehouse 01](https://commons.wikimedia.org/wiki/File:George_Street_Gatehouse,_Parramatta,_NSW_01.jpg), Chris Olszewski (Kgbo) | BY-SA 4.0 | Street face, brick bond, cream quoins and tracery, two through-arches, corner turret |
| G2 | [Wider street view 02](https://commons.wikimedia.org/wiki/File:George_Street_Gatehouse,_Parramatta,_NSW_02.jpg), Kgbo | BY-SA 4.0 | Main opening about 27% of visible facade width, turret height about 73% by image measurement. Bollard and iron fencing |
| G3 | [Oblique Tudor Gatehouse](https://commons.wikimedia.org/wiki/File:Tudor_Gatehouse_-_Parramatta_Park,_Parramatta,_NSW_%287822340506%29.jpg), sv1ambo | BY 2.0 | Faceted projecting oriel over arch, tower return, side wing and gate depth |
| G4 | [Tudor Gates](https://commons.wikimedia.org/wiki/File:Tudor_Gates,_Parramatta_Park,_built_in_1885,_Parramatta,_New_South_Wales,_Sydney_-_Wiki0078.jpg), Sardaka | BY-SA 3.0 | Opposite oblique angle, alternating masonry and arch profiles |
| H1 | [Old Government House 010](https://commons.wikimedia.org/wiki/File:%281%29Old_Government_House_010.jpg), Sardaka | BY-SA 4.0 option | Five upper bays, two near pairs, hipped roof, deep eaves, pale walls and dark shutters |
| H2 | [Portico 002](https://commons.wikimedia.org/wiki/File:%281%29Old_Government_House_002.jpg), Sardaka | BY-SA 4.0 | Four columns, cornice dentils, radial fanlight and recessed panelled entry |
| H3 | [Front lawn](https://commons.wikimedia.org/wiki/File:Old_Government_House,_Parramatta_July_2018.jpg), Nick-D | BY-SA 4.0 | Low fence, open lawn, mature framing trees, set-back links and pavilions |
| H4 | [Rear courtyard](https://commons.wikimedia.org/wiki/File:Old_Government_House,_Parramatta.jpg), BriMiDra | BY-SA 4.0 | Chimneys, gutter returns, white sashes, central service door |
| H5 | [Spring](https://commons.wikimedia.org/wiki/File:Old_Government_House,_Parramatta_-_spring.jpg), Michael Cleary | CC0 | Oblique, screened by flowering trees. Seasonal comparison only |
| R1 | [Park river](https://commons.wikimedia.org/wiki/File:Parramatta_Park_%28494267672%29.jpg), [weir](https://commons.wikimedia.org/wiki/File:Parramatta_Park_%28494267614%29.jpg) and [path](https://commons.wikimedia.org/wiki/File:Parramatta_Park_%28494267844%29.jpg), edwin.11 | BY 2.0 | Dark olive water, broken canopy reflections, uneven bank cover and asphalt edge. Appearance only, see geotag conflict below |

File pages and image downloads were checked, using Wikimedia thumbnail and imageinfo endpoints where full-size requests were rate limited. If reused, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) permits redistribution with attribution. Credit author, work and source, link licence and describe edits. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) and [3.0](https://creativecommons.org/licenses/by-sa/3.0/) also require share-alike for distributed adaptations. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) has no attribution condition. Check other rights before distributing.

G1 EXIF gives −33.812936°, 151.000642° (reported horizontal positioning error 25 m), G2 Commons gives −33.812919°, 151.000472°. Treat these as guides, not survey controls. H5 has an unverified Commons camera point at −33.811325°, 150.997563°. Reject R1 coordinates, which all place the camera near central Sydney despite the park titles. No verified matching river station or precise lens match.

[National Trust NSW](https://www.nationaltrust.org.au/places/old-government-house/) describes the house, surrounds and portico. [Greater Sydney Parklands](https://www.greatersydneyparklands.nsw.gov.au/parramatta-park-heritage/park-heritage) documents the park infrastructure. The [heritage summary](https://en.wikipedia.org/wiki/Old_Government_House,_Parramatta) describes the Georgian main block, linking ranges, flanking pavilions and 1885 Tudor Revival gatehouse. The [NSW Heritage inventory](https://www.hms.heritage.nsw.gov.au/App/Item/ViewItem?itemId=5051462) returned a web firewall page, so the primary listing needs checking before dimensional sign-off. No reuse rights assumed for agency imagery.

**3D asset search.** Inspected the first 48 [Sketchfab Parramatta results](https://api.sketchfab.com/v3/search?type=models&q=parramatta), [Old Government House](https://api.sketchfab.com/v3/search?type=models&q=old%20government%20house) and [George Street Gatehouse](https://api.sketchfab.com/v3/search?type=models&q=George%20Street%20Gatehouse). No relevant redistributable landmark model was identified in that sample. A public viewer alone does not grant a download or redistribution licence. Seek measured plans or permission for multi-angle capture before treating the unseen sides as accurate.

## Updated pilot pipeline

* [Nine material maps](../parramatta-park-v2/materials) use 512 × 512 WebP. High and Ultra sample renormalised OpenGL normals on slate and brick. Diffuse maps use sRGB, normals use linear data. Plaster and stone share a two-scale grain and base darkening. The clean asphalt replaces the first pilot’s regularly repeated crack. Grass, gravel and road blend through a vector mask with local contact shading. Roughness is estimated. No site-specific reflectance or scanned surface detail was available.
* [Tree baker](../parramatta-park-v2/tools/canopy.py) creates paired branch skeletons and crown textures for two eucalypt forms, a spreading fig and a paperbark. Bent leaders, fork thickness, taper, broad versus lance-shaped leaves and colour ranges are authored approximations. [Renderer](../parramatta-park-v2/vegetation.js) uses the same skeleton endpoints for instanced near sprays and matching distant silhouettes. Upper atlas row contains sprays, lower row whole trees. Normal delivery is 2048 × 1024 on High/Ultra, 1024 × 512 on Low/Medium. If the requested atlas fails, the loader tries smaller files down to 256 × 128. Close grass and dry leaves around trunks are desktop detail. The lower bank rushes are illustrative.
* The [geographic register](GEOGRAPHIC_DATA_SOURCES.md#planting-reference) distinguishes the mapped memorial from estimated stems. [context.bin](../parramatta-park-v2/context.bin) freezes 2,290 background placements from the seeded f092fab pilot, excluding replaced groups and a 5 m radius around authored positions. Each record contains two little-endian signed 16-bit decimetre coordinates and two bytes for form and scale. Runtime uses integer division by 64 for form and division by 154 for size. This replaces the old canvas readback and repeated spacing search. Background trees are compatibility scenery.
* [Heritage](../parramatta-park-v2/heritage.js) batches by landmark and material. [Landscape](../parramatta-park-v2/landscape.js) creates the daylight sky, ground mask, shading, ripples and a 512 × 256 reflection near the bridge on High/Ultra. The [screenshots](park-preview/) and cover are in-engine captures. No aerial or reference photograph is packaged. Map data © OpenStreetMap contributors, Geoscience Australia, Mapzen and underlying providers as listed in the [data register](GEOGRAPHIC_DATA_SOURCES.md).

### Reproduction

Use Python 3 with NumPy and Pillow including WebP support, from `parramatta-park-v2/`. Download the named 1k diffuse and two OpenGL normal JPEGs to a single directory, preserving filenames. Only the optional terrain builder contacts a service when no local GeoTIFF is supplied. The browser uses committed assets.

```sh
python tools/materials.py /path/to/jpeg-cache
python tools/canopy.py
python tools/terrain.py /path/to/ga.tif
# Optional comparison against the separate research file
python tools/terrain.py /path/to/ga.tif /path/to/dem_slice.tif
python tests/assets.py
```

The terrain builder rejects a mismatched source hash. Rebuilding the profiles, atlas pair and material files locally returned matching SHA-256s. Exact WebP bytes can vary by encoder version. The site list and historical background snapshot are inputs to the pipeline. The tests check mask exclusions, trunk clearance, background spacing around those sites, terrain seams, spot heights, atlas dimensions and transparency.

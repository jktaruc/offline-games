# Parramatta Park 2.0 | review plan

## Decision for this build

Start at George Street, cross the forecourt, take the path uphill to Old Government House and visit the river from Noller Footbridge. Only this corridor is under visual review. The rest of the v1 explorer is compatibility scenery. **Hold expansion until user approval and an evidenced 8/10 in each major visual category.** After three unsuccessful meaningful refinements, stop and change technique (e.g. measured drawings, authorised scans or authored GLB). Never infer quality from triangle counts.

At base 3925e24 the live HTML and repository file matched (1,027,791 bytes). A Chromium smoke test reached the 3D House scene. Its single file contains Three r128, map, compressed heights, a 12-entry gazetteer and gameplay. The 217-point circuit measures 3,125.66 m. The fixed-height plane, generic seven-bay façade, paired lodges, coarse terrain colour raster and faceted trees are poor fidelity references. Keep the local metre grid, collision and deck queries, stamp contract, wildlife, day/night, bike, touch, map and aerial controls. Keep Three for the pilot. A renderer migration needs comparative frame time and memory data on the same phones.

The pilot has a geographic basis and enough licensed reference material for **interpretive** façades. It cannot establish a surveyed twin. Ground truth for heights, tree positions and parts of both buildings remains incomplete. See [data](GEOGRAPHIC_DATA_SOURCES.md), [assets](ASSET_MANIFEST.md), [comparison](VISUAL_QUALITY_BENCHMARK.md) and [budgets](PERFORMANCE_BUDGET.md).

## Current review scope

The second pilot retains the four stations. The new inputs are a pinned LiDAR-derived DEM, explicit planting groups, four baked tree profiles and tiered material maps. The [paired captures and scores](VISUAL_QUALITY_BENCHMARK.md#rebenchmark-after-the-asset-pipeline-change) show progress in vegetation and ground treatment, with a 6/10 overall developer assessment. No category has reached the required 8/10. This remains a review build.

|Check for this round|Outcome|
|---|---|
|Keep the patch seamless and RMS below 0.15 m against the downloaded samples in the inland test mask|0.097 m RMS, all edge posts match. Absolute elevation accuracy remains open.|
|Exclude all 64 trunk bases from mapped road widths and keep both entrances open|Clearance test passed for mapped roads and selected footpaths. Only the memorial is within the compacted forecourt. On-site access remains unverified.|
|Avoid desktop atlas and normal downloads on Medium, exercise missing assets and offline entry|Both simulated browsers loaded the mobile atlas. Chromium reopened offline and both browsers exercised the 2D fallback.|
|Check the same four High frames and retain the previous captures|Repeated within tolerance on Chromium. No physical iPhone or visitor study.|
|Approval to expand|Pending. Keep work confined to this corridor.|

## Proposed exit tests

|Phase|Smallest change and evidence required to advance|
|---|---|
|0 · research|Record source, licence, resolution and uncertainty for every shipped layer. Exclude unlicensed sources.|
|10 · pilot first|Four repeatable cameras, paired references, no labels obscuring silhouettes. Apply the visual and approval gate above.|
|1 · geography|Validate elevations against independent control points at gate, hill, amphitheatre, creek, ovals and Mays Hill. Report horizontal and vertical RMS and max error. Target ≤1 m vertical RMS. Check tile seams, bridge clearance and shared map alignment. Circuit within 5% of 3.1 km.|
|2 · buildings|Finish the two pilot landmarks, then Dairy and Rangers cottages, Bath House, memorial, Macquarie and Mays gates, stones, stadium, aquatic centre and bridges. Require two aspects, scale checks, approved material licences and a blind identification test per major building.|
|3 · landscape|Survey representative gum, fig, paperbark, rose garden and riparian plots. Match canopy coverage within 10 percentage points per plot. Audit zero trunks in roads, structures, ovals or documented clearings. Profile instancing, wind, close grass and impostors.|
|4 · ground details|Verify surface and furniture tags along one block at a time. Check 1.65 m eye-level frames and zero floating kerbs, signs or benches.|
|5 · water and sky|Compare banks and five solar presets at fixed exposures. Check reflection cost, bank gaps and shadow stability in motion.|
|6 · city|Validate CBD tower bearings within 2° from three park positions and document height sources. Cull distant detail by screen size.|
|7 · exploration|Run a complete tour on foot, bike and aerial with collision checks. Verify first/third person, navigation, photo mode, independent audio controls and 12/12 save round-trip.|
|8 · performance|Profile all presets under the [budget](PERFORMANCE_BUDGET.md). Trial GLB/Meshopt and KTX2 only against measured baselines.|
|9 · resilience|Inject network stalls, missing files, context loss and offline reloads. Every case must reach a usable view or retry and map. Repeat on iOS Safari.|
|11 · automation|Chromium and WebKit, portrait, landscape and desktop, touch, saved and fresh passports, fixed-view image diffs, console and cache checks. Separate physical-device evidence.|
|12 · publish|Only a tested preview under parramatta-park-v2/. Verify the Pages run, live scene and unchanged v1. Repeat for approved releases.|

For each phase isolate the diff, record source versions, screenshots, test output, frame timings and outstanding failures, then commit separately. No paid service, runtime geodata call or extraction from proprietary mapping platforms.

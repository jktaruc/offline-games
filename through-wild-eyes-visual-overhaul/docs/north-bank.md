# The north bank

This district belongs to the Visual Overhaul Powerhouse edition. It uses the same local metres as the shared park. Nothing in the shared park, the archived flight or the other editions needs to be rebuilt.

## Visiting

Fly south from the grey-headed flying-fox camp towards the stadium. To the east, the cathedral spire stands beside the palm-lined paths of Prince Alfred Square. Church Street and its light rail run along the far side of the square.

In Sandbox the two flyers can start in the air at **The ring of lights**, **The sandstone spire** or **The green by the spire**. Choose the time of day there. Direct links for Free Roam accept the following query strings.

- `?mode=free&species=flyingfox&view=stadium&autostart=1` starts at night.
- `?mode=free&species=cockatoo&view=cathedral&autostart=1` starts in morning light.
- `?mode=free&species=cockatoo&view=square&autostart=1` starts above the river looking towards the gardens.

The camera settles into the regular chase view after six simulation seconds or on a manual look. These entries leave the stored time preference alone. The two story routes and guest station retain their own starts.

## Layout and rendering

The playable boundary follows the park-side kerb, 8.55 m south of the centre line. The road runs from the junction with O'Connell Street through Church Street to the eastern edge. Flight assistance steers back towards the park, and movement is constrained to the playable side even without assistance. The western park, camp and route to the river remain accessible. The far verge and haze are scenery. The overview and accessible 2D flight use the same outlines and boundary.

The field stays open in the collision model. The roof, stand tiers, crossbars, cathedral tower and other buildings have their own solid volumes. A cell index narrows elevation queries while preserving the original roof numbers. The stadium deck sits above the highest terrain sample to avoid cutting into the shared ground mesh.

The floodlights sit on the inner edge of the canopy. Light on the field and seats is precomputed and modulated by the existing solar clock. The glare varies with distance and viewing angle. The building windows, tram shelters and street lamps respond to the same daylight cycle. The scene uses approximated architecture, vegetation and roof heights, with no external models or live tile requests.

## Sources and reproduction

Map geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The compiled extract in `js/north-data.js` is available under the same licence. It includes outline and alignment data, without user or changeset records. Key source objects include relation 9487753 and ways 683932190, 683932191, 955227002, 914277256 and 562339073. Heights use tagged height or floor counts where available and estimates elsewhere.

For an intentional data refresh, download the [OSM XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=150.998,-33.814,151.008,-33.805) and run `python3 tools/twe/north_bank.py path/to/map.xml` from the repository root with Shapely 2 installed. OSM changes over time. Use the committed geometry to reproduce this version. The builder excludes buildings already present in the park and riverfront. Run the Visual Overhaul build tool after changing geometry.

Architectural references include [Populous](https://populous.com/showcases/commbank-stadium), the [Western Sydney Stadium lighting drawings](https://majorprojects.planningportal.nsw.gov.au/prweb/PRRestService/mp/01/getContent?AttachRef=SSD-8175%2120190228T021002.210+GMT), [St Patrick’s Cathedral by GMB](https://www.gmbarchitects.com/projects/st-patricks-cathedral-diocese-of-parramatta/) and the [City of Parramatta square landscape masterplan](https://www.cityofparramatta.nsw.gov.au/files/assets/public/v/1/publications/prince-alfred-square-landscape-masterplan.pdf). The game contains original geometry. It does not redistribute reference images.

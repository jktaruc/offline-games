# Jeepney City 2.0 · University Belt
Free geographic playtest, preview 09. The published Jeepney City, Living City and private premium package are separate and unchanged.

- Main drive: a compressed turnaround loop on the two actual España carriageways, from Morayta to Lacson and back. The windshield sign is inspired by the Cubao–Remedios route via Quiapo. This is not its complete real-world itinerary. Morayta–Recto is the longer second drive.
- España Side Streets is an optional free challenge from day one: turn onto Cayco, Loyola and Tolentino before returning to España. It is a game loop, not a claim of a jeepney franchise route. Route selection is temporary; career gains save normally.
- Mapped roads and building footprints, plus original simplified UST, FEU and UE landmark meshes and elevated LRT-2 decks on mapped alignments. Widths, façades, boarding zones, support placement and traffic timings are game approximations; not a live transport guide.
- España’s mapped median barriers sit between carriageways. Checkpoint cones are centred, and curbside drop-off markers stay steady.
- Preview 05 adds authored UST tower and courtyard geometry, Art Deco facades on mapped FEU hulls, Recto frontage, and batched shopfront and rooftop detail. Architectural references: https://www.ust.edu.ph/the-ust-main-building-and-its-treasures/ and https://www.feu.edu.ph/6-feu-buildings-are-national-cultural-treasures/ . No photos are distributed.
- Existing free jeepney, garage, route unlocks, passengers and change, conductor, fuel, shift economy, language, storage support and update UI. University Belt traffic follows the new route geometry; pedestrian crossings and the full second district are not part of this preview. Same career data can be copied into this preview without touching original storage. Premium is not distributed here.
- Yellow bays read JEEP STOP. White arrows mark turns only and never overlap a bay. A rider’s active destination has a steady DROP-OFF / BABAAN sign.
- The street-level mini-map follows the jeep. Tap it to see the full loop; the marked ring and on-screen label identify the next pickup or drop-off.
- Keyboard (WASD/arrows, C for camera) or mobile pedals plus horizontal drag. Release the brake before accelerating; hold after a full stop to reverse. Chrome/Safari with WebGL use the 3D views. A map renderer with the same driving rules is automatic without WebGL, or available with ?map=1. Use ?touch=1 for the pedal layout on desktop.
- Built-in save export/import for this preview. The same-browser copy action only reads the previous Living City free preview; other origins can use a compatible JSON backup if they have one. Back up your progress before replacing this preview's copy.
- First online visit installs an independent version-checked service worker; no third-party scripts, tiles or audio files. It will not update a running shift. A ZIP can also run by opening index.html if the browser allows local JS.

## Provenance and development
Adapted from the public/free Phase 6 Living City release: jktaruc/offline-games@58c0580dee1f91d1c1decfe60b7875390845042a.
Map: OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright), bbox and date in ubelt-map.json. Layout grounded in https://www.ust.edu.ph/campus-life/ and https://www.feu.edu.ph/campus-map/. Credits for the inherited assets are in THIRD_PARTY.txt. No university photographs, prerecorded voice or premium package assets are included.
To reproduce the OSM data, save an OSM API XML extract using the bbox in the map metadata as map.osm in this folder, then run python3 export_map.py . . Never fetch map data at game runtime. Geometry is batched for mobile.

## Geographic source notes
- Cubao–Remedios via Quiapo/L. Guinto and Cubao–Recto via España appear in the published LTFRB GTFS snapshot: https://github.com/sakayph/gtfs/blob/master/routes.txt . The game’s round trips, turnarounds and boarding zones are adaptations, not complete live services or directions.
- Expanded OSM coverage includes Dapitan, Recto, Legarda and the approach to Mendiola. The LRT-2 anchors are the OSM Recto and Legarda station polygons; the LRTA confirms both as elevated-line stops: https://www.lrta.gov.ph/railway-operations/ . Widths and textures are estimates, not engineering measurements.
- Models are original approximations using OSM footprints/anchors and local references. San Beda is represented by the Abbey frontage (https://montserratmanila.org/); no interiors or exact height and material survey.

## Preview 07 drive and compatibility notes
- Pause → Driving controls configures virtual wheel or buttons/drag, sensitivity, and chase distance. The on-screen PARK button or Space engages the parking brake. 3D cycles chase, cockpit, aerial and hood; the low-graphics map has three map views instead.
- Narrow bays tuck toward the travel lane; an opposite-heading jeep cannot board or drop off. Short change is returned and a complaint is deducted rather than crediting the shortfall.
- OSM station buildings are simplified, and trains follow sampled OSM tracks as scenery rather than operating on the real timetable. Side-street alignment comes from the map; sidewalks, supports and clearances are play-scale approximations.
- The 3D world uses spatial batches and distance culling for small detail. No physical-phone frame-rate target can be certified from the cloud fallback.

## Preview 08: sidewalk life
Nine illustrative street-food carts serve taho, banana cue, siomai and fish balls, with vendors and short sidewalk walks for students and commuters. Locations are selected from mapped streets, but these are not named or verified businesses. Placement avoids roads, building polygons, marked crossings and pickup/drop-off bays from all preview routes. Ambient people are not fares, do not cross traffic or trigger collision penalties, and do not affect saves. The two animated 3D batches have a distance limit; the low-graphics mode uses simpler street-zoom symbols.

## Preview 09: tight-turn and touch controls pass
- Steady teal guides mark two particularly tight manoeuvres. Brake before the Cayco-to-Loyola right turn and take it at about 14 km/h; take the wide Lerma turnaround at about 18 km/h. The HUD names each manoeuvre before entry. The bay markings and route geometry stay separate.
- A narrow seam at the Lerma junction is rendered and driveable for the long jeepney. It is a preview approximation, not a measured curb reconstruction. Traffic checks its upcoming lane rather than braking for a player on the other leg of the Lacson hairpin.
- The sensitivity setting changes thumb response without limiting full steering lock. Buttons, keyboard, saves, edition gates and route unlocks are unchanged.
- Run `node check-preview.cjs && node check-driving.cjs` for offline/cache, steering, route and body clearance checks. The driving test completes 24 collision-free geometry laps (three layouts, standard/long body, dry/wet, and low/high wheel settings). This test does not model traffic or passengers; automated local Chromium playtests are separate from physical phone testing.


### Preview 10 · Street identity (Phase A)

Eleven illustrative sidewalk pockets, including a walking taho hawker with an aluminum-pail yoke, a compartmented sorbetes cart, open frying counters, a buko drinks trolley, fruit crates, a balut basket, and hanging sampaguita garlands. Only the taho hawker moves between serving points in this phase. Local storefronts have original names, distinct counters, grilles, corrugated awnings, electromechanical meters and restrained street furniture, built on the existing map hulls. These are fictional vendors and businesses, not current stall listings. No additional collision bodies, gameplay tasks, or save changes.

References: [The Varsitarian’s interviews on the UST-area food strip](https://varsitarian.net/like-ugbo-food-strip-near-ust-goes-viral-for-student-approved-dishes/) informed student-side retail density; [Taho street vendor reference](https://eatyourworld.com/destinations/asia/philippines/manila/what-to-eat/taho/) informed the yoke and pails. Only original game meshes and procedural signs are distributed; reference photos are not bundled.


### Preview 11 · Soundscape foundation (Phase B)

Two licensed Manila-area field recordings are bundled locally as positional, short fades: street traffic at vendor pockets and jeepney cabin/road sound around rival jeepneys. Rail rumble follows the nearest moving LRT set; bells and rain-on-roof accents are synthesized, not recordings of a specific church or train. Pause → Street sound mix offers independent Vehicles, Ambience, and Music sliders with local persistence; existing gameplay cues and master mute are retained. Audio starts under the existing browser gesture policy. Recordings have a two-source cap, are quiet in the distance, and reset on pausing or leaving earshot. Distinct vendor/passenger/barker voice recordings and karaoke are not included in this pass.


### Preview 12 · Living sidewalks (Phase C)

Street actors use age- and role-specific silhouettes, including uniformed students with backpacks, commuters, parents and children, guards, a cleaner with a broom, a courier, traffic staff, and barkers who gesture. A limited shared set of body meshes uses distance-based limb detail, with waits at sidewalk destinations and staggered walking. These figures are scenery: they do not enter traffic or replace real fare-paying passenger queues. Existing passenger hails and boarding use their original stop logic.


### Preview 13 · Daily routines (Phase D)

Time windows govern the vendor models and sidewalk roles: morning taho, midday food and deliveries, afternoon carts and campus crowds, and a balut stall with warm storefront lighting in the evening. Two additional traffic slots can become active in the afternoon, away from the player. School dismissal now uses the existing UST · España loading zone on each playable loop; not a blanket expansion of the school radius and not an assertion about the real campus timetable. Dawn, daytime and evening use the same existing career clock, saves and fare rules. On devices with a local Tagalog voice, vendor calls and route announcements are optional, distance-scaled, and share the Voices slider with passenger lines. No cloud speech or bundled spoken recordings.


### Preview 14 · A short driver break (Phase E)

Teal Pahinga pull-outs mark validated curb spots near vendors. Park, apply the parking brake and open Pause to buy a snack/drink during that vendor's hours. Once per shift, optional, charged in the existing receipt. No hunger or pressure to buy. Rest and fuel still use the existing pause and refuelling systems. Larger encounters and collectible ornaments are not introduced.


### Preview 15 · Quality controls and regression pass (Phase F)

Garage → Graphics and street density adds Auto, Low, Medium and High render presets and independent sidewalk/traffic density settings. Low reduces animated detail and disables shadows; Medium caps pixel ratio and halves the shadow-map width. Auto keeps the existing measured fallback. Game routes, passengers, saves and free-edition restrictions are unaffected by sidewalk setting changes. Texture-atlased shop signs, near/far character detail, 14 pooled traffic vehicles and at most two active sampled audio sources keep the added workload bounded.


### Preview 16 · Tailored pedestrian models

Original skinned pedestrian meshes replace the capsule-like figures near the camera. Faces, hands and shoes are shaped rather than simple spheres, and uniform collars, bags, aprons, hair and hats give silhouettes that vary by role. At most three detailed sidewalk figures appear on Low and seven on other settings; farther walkers stay in the existing instanced batches. Riders and the conductor share the original geometry system, with their existing fare, walk and boarding logic preserved. No external assets or save migrations.


### Preview 17 · Reference-based student

The student uniform is based on the supplied art reference: warm tucked shirt with small folds, dark belt, green ID lanyard, shaped backpack with a side bottle, and swept hair variants. Nearby student walkers have a small counter-swing and a relaxed stationary stance. Fare-paying students at eligible loading spots use a short bent-elbow wave; ambient students do not hail or create fares. The far-distance crowd, schedules, boarding triggers and save format are unchanged. The reference image is not included in the game.

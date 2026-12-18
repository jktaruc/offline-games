# Asset and permission register

|Input|Use and provenance|Permission and limits|
|---|---|---|
|V2 park files|Existing local Three.js r128, JSON, terrain, relief, context, vegetation, landscape and heritage renderers, WebP materials. Requested relative to the sibling V2 directory.|[Geographic sources](../../docs/GEOGRAPHIC_DATA_SOURCES.md) and [asset credits](../../docs/ASSET_MANIFEST.md). © OpenStreetMap contributors under ODbL, adapted GA elevation under CC BY 4.0, Mapzen context, Poly Haven CC0 textures, Three.js MIT. Keep credits with the game. The underlying elevation sample interval is distinct from the rendered 4 m grid.|
|Wild prototype|Local cockatoo rig, Barlow Condensed ExtraBold, adapted V2 adapter, contact paths, touch input, HUD, wind and wing sound, cache logic.|Same project reuse under the owner's instructions. [Barlow OFL](../../wild-parramatta-park/OFL.txt). No external licence inferred for project code.|
|V3 Wild|Flight equations and night departure reference from [wildlife.js](../../parramatta-park-v3/js/wildlife.js).|Same repository, owner-requested reuse. No imported V3 binary, separate engine or copied camp coordinates.|
|Flying fox|Original real-time mesh, coloured face, dark articulated membranes, ears, feet and russet mantle. Appearance informed by [museum descriptions](SPECIES_DESIGN.md).|Procedural interpretation. No third-party model, photographic texture or wildlife recording. Anatomical measurements and grip animations need expert review.|
|Food and water sites|Original instanced seed pods, berries, figs and gum blossoms. Authored branch assignments and sampled shore approaches.|Procedural interpretation within V2. No surveyed botanical or roost locations. See [simulation](WILDLIFE_SIMULATION.md).|
|Flock and calls|Two original low-detail companion rigs in flock.js, a synthesised call and responses in game.js.|Gameplay approximations. No field recordings, sampled calls or external meshes.|
|Life Story companions|One scaled copy of the active species rig, using the same flight and branch poses. Generated on first approach to the family site.|Original game behaviour using existing assets. Juvenile anatomy, nursing and food transfer remain approximations.|
|Key art|Original generated wildlife illustration encoded as WebP for the selector.|Illustration only. It does not portray actual rendered gameplay or document the park.|
|Captures|Local Playwright output in benchmark/.|Project screenshots. The map attribution and data sources above apply. Not wildlife observations.|

Missing for later phases are validated close-up locomotion clips, species-specific calls with explicit redistribution terms, surveyed habitat resources and coverage of the real camp. Retain local synthesis and avoid requiring online services.

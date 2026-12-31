# Parramatta Park · Through Wild Eyes

This is a small standalone 2.5D park flight. Choose a morning cockatoo or a twilight flying fox. Two companions follow the player. The guided route takes about 84 seconds. It pauses over George Street Gatehouse, Rumsey Rose Garden, Old Government House, the Bath House, The Crescent, the Parramatta River footbridge and Dairy Cottage.

Choose **Explore** for an untimed flight. Tap to fly toward a spot or drag to steer. The arrow keys and WASD work on a keyboard. Pinch or use the minus and plus buttons to change magnification. Choose **Map** or press M to select a numbered stop or its name. The map shows visits saved for this species. The progress counter tracks the current flight. Take over any time, then use **Guide** to see the remaining stops. Escape pauses, resumes or closes the map.

## Data and illustrations

The horizontal layout uses the same local east/south metre frame as the other park previews. The camera foreshortens the ground, draws objects from back to front and offsets the crowns with the camera. The buildings, wildlife and trees are enlarged, with illustrative vegetation, pathsides, lighting and garden beds. The flight is a stylised interpretation unsuitable for navigation.

- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Map data is available in [map.json](map.json) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). This subset of the v2 park data retains water, paths, park outlines, loop, surfaces, creek, river and bridges. Roads are limited to the illustrated area.
- Landmark centres follow the [v3 park landmarks](../parramatta-park-v3/data/landmarks.json). See [park data sources](../parramatta-park-v3/docs/GEOGRAPHIC_DATA_SOURCES.md).
- The building and tree sheets were painted for this preview using OpenAI image generation with two in-repository 3D park screenshots as building references. The animals and optional synthetic nature sound effects come from [River Flight](../through-wild-eyes-25d/). The water, plants, visitors, ducks, ibis and flight effects use local Canvas drawing and animation.

## Browser checks

Serve the repository on localhost port 8784 and run `node tests/parramatta-flight.cjs` with Playwright installed. The test advances the display clock and checks both tours, controls, the destination list, guide handoff and persistence. Also check a real-time flight, simultaneous input, interruption, rotation and a fresh offline tab after the service worker has installed. The worker is scoped to this folder and only removes older pp-flight- caches. Visits, sound and species use the separate pp-flight-v1 local storage key.

The game uses unbundled modules targeting iOS and Safari 15 and Canvas 2D, with no WebGL requirement. Set `?q=low` to lower backing resolution, terrain detail and animation rate. The 3D comparison link requires a connection unless that preview is already installed. Targets iPad mini 4. Physical-device testing is pending.

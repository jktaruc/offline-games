# Through Wild Eyes · River Flight

A 48-second 2.5D comparison flight for the Visual Overhaul. This small game follows an illustrated fictional river. It has no shared saves or gameplay dependencies. The 3D link leaves the preview and needs a connection unless that game is already cached.

## Try the comparison

1. Pick Cockatoo at first light or Flying fox at nightfall. Choose **Guided flight** to see the group depart, visit six feeding spots and land.
2. Use **Take flight** for the same route under manual control. Hold the scene, the flight button, Space, W or Up to climb. Release to glide. Look for gum nuts or flowers and fly through the glow. **Vision** or **Scent** adds a dotted approach line.
3. **Guide** hands the controls to the pilot. Press **Take over** or hold the scene to steer again. Any guided segment puts the score in the guided category. End-of-flight buttons switch the animal or start a solo attempt. The menu also links to the 3D version.

## Scope and assets

The horizontal route uses depth layers, different camera travel and size for the canopy, wingmates, bank and distant panorama, water highlights and depth-dependent reflections. It uses 2D canvas with no mandatory GPU features. Local Web Audio effects are optional. The flight is a short art and controls study. It does not include the full 3D progression or open map.

The cockatoo uses four original illustrated poses from the River Reverie study in this repository. The two river panoramas and grey-headed flying fox sheet were created for this preview with OpenAI image generation. The plants, water effects and motion are drawn in code. The picture files are WebP. All game files are served locally, with a separate service worker, a cache named with the twe-riverflight- prefix, and a twe-river-flight-v1 storage key for preferences and best scores.

## Verification

Target Safari 15 and iPadOS 15.8. Use ?q=low to cap canvas pixels and draw rate. For a replayable Chromium smoke test, serve the repository root on port 8784 and run the following with Playwright installed.

```sh
node tests/river-flight.cjs
```

The test advances the display clock, sends climb and release inputs in response to the same directional hints as the player, then checks a full guided run for both species. Also check phone and tablet touch, rotating while held, pause and resume, a fresh tab with the origin offline, and switching species on the result screen. Targets iPad mini 4. Physical-device testing pending.

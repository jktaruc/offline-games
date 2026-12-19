# Cockatoo · motion reference review

[Living World on a phone viewport](benchmark/flock-hud.jpg) · [Portrait](benchmark/cockatoo-portrait.jpg) · [Game camera recording](benchmark/pip.mp4) · [Adult and juvenile views](benchmark/models.jpg)

The menu uses **Cockatoo**. Pip was the name of the supplied motion reference. Select **Free Roam** and **Cockatoo** for the full perched pose and an unobstructed takeoff. All modes still use the cockatoo species ID and the same saved progress. There is no equipment on the bird. The flock and flying fox retain their own designs. The geographic slice is unchanged.

## What the reference establishes

The supplied 1,024 × 1,536 video shows seven seconds from a single angle, at 30 frames per second. It establishes the raised fan, warm cheek, visible orbital skin, bill, breast, grip and alert posture. The neck and part of the breast were obscured by equipment. Their exposed surfaces, the opposite side, back, open wings, juvenile and all airborne movements are artistic interpretations.

Rig Hero 2.0.1 registered the clip locally as a motion reference. Its 2D Spine exporter cannot directly drive this rotating 3D model. The transfer uses sparse measured poses in [cockatoo.js](../cockatoo.js). The in-game mesh is rendered at every angle. No reference frames are played on screen.

|Source frame|Observed eye position in source pixels, approximately|Pose|
|---|---|---|
|0|267, 414|Balanced upright|
|30|232, 428|Lean towards the bill|
|46|Lid closed|First blink near the bottom of the dip|
|90|293, 396|Head high and back|
|125|Lid closed|Blink on return|
|156–160|235, 443 before the blink|Deeper dip and third blink|
|180|280, 407|Lift|
|210|Loop boundary|Return to first pose|

The earlier cockatoo at `7752390` supplies the bill, skull, body, folded wing shells, tail and shared feather atlas. Pip retains the recorded head beats, animated eyes and separate toe group. Translation and pitch are authored for this rig using the observed timing. The eye surface contracts over a patch of orbital skin.

The crest movement is an artistic addition. Eleven curved plumes lie swept back at rest. As the head lifts, the longest rise first, the outer feathers follow and the whole fan settles on the return. Opening the wings also lowers the fan, even during that lift. Position and normal buffers change only while the crest moves. Gravity and joint contact remain approximations. The feet are placed along a branch tangent and have a separate ground pose. The camera compensates for branch angle at rest. Dragging the scene changes the view without rotating the grip.

## Review

1. **Placement.** Check the restored cheek and hooked bill from the side, then both feet and the low crest in the opening view. The adult, juvenile and flock comparison uses the actual game meshes.
2. **Continuity.** Check the three blinks, first and last poses, wing openings and crest fold. The flight rig retains the same beat for left and right wings. The folded and extended wing meshes overlap briefly on transition.
3. **Contact and framing.** The in-game portrait includes the branch and tail. Check branch alignment at all 24 sites and tail clearance on flat ground. Camera rotation, food interactions, banking and landing can change what is visible. Individual toes follow a nominal branch radius and do not solve collisions against bark.

This is a developer self-review. The silhouette is stylised, and the individual barbs, ankle scales, chest texture and shadows are coarser than in the reference. Thin feather tips can shimmer on Low. The clip uses a fixed simulation clock at 15 fps for review. Its playback rate is independent of the measured device frame rate.

## Reproduce

Serve the repository at localhost port 3000 and run from this game directory. The game requires no build step. Playwright checks use the configured Chromium and WebKit executables.

- `node --test tests/*.test.js` includes the 211 pose samples, wing symmetry, save compatibility and progression tests.
- `python tests/mechanics.py` checks touch, keyboard, perches and landings.
- `python tests/models.py` and `python tests/visual.py` compare against fixed views. The model test also blocks the shared atlas and tries launching.
- `python tests/visual.py --pip --update` intentionally regenerates the portrait and the game recording. Use a clean development branch for capture.
- `python tests/play.py chromium` checks switching species and cameras, offline loading and error paths. Run the touch checks with `webkit` too.
- `python tests/tablet.py chromium` forces WebGL 1 at tablet dimensions. The WebKit variant exercises its default context. Both are emulations.
- `python tests/cold.py --pip` samples cold startup. See [measurements](MOBILE_PERFORMANCE_BUDGET.md#pip).

## Rig Hero capture checks

The external Three.js rig was reviewed with the Rig Hero 2.0.1 idle gate and its default limits. The [measured input](benchmark/pip-idle.json) and [eight results](benchmark/pip-idle-checks.json) are kept with the recording. The gate can be rerun against a working copy of the input with `node path/to/skills/rig-hero/scripts/gate.mjs pip-idle.json --kind idle`. The previous negative control with the right foot drift set to two pixels failed the one-pixel limit.

For this measurement, Chromium rendered frames 0–210 at 1/30 second intervals in a 448 × 448 orthographic view, 700 pixels per metre. The shader emitted the base colour before lighting. The camera was at (−1, 0.225, −0.87), aimed at (0, 0.179, 0). No samples touched the border. The setup initially needed a wider crop to include the end of the tail. Frame comparisons use the union of consecutive figure masks. The enclosed-gap measurement covers rows 131–336 of the solid body, excluding intentional openings in the crest and grip. One projected point per toe group measured foot movement.

- First and last frames matched. The largest mean frame difference was 4.78 on a 0–255 scale during the crest lift. Extending the rise from 21 to 32 frames brought the peak-to-mean change from 3.207 to 2.943, below the 3.2 limit.
- Both feet had zero measured drift. The chest travelled 2.45 pixels vertically, and the head pitched through 7.79°.
- The measurements test motion continuity. They do not establish resemblance to the original from unseen angles or GPU performance.

The motion source SHA-256 was `007432e45e3157e085895f6e45df2b5f66368a9a4550c0b6199b6327be614523`. The portrait recording SHA-256 is `fbd004477e65541c5173f67f565b5e1a84cf255200c46cba68b6587e933914aa`.

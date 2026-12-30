# Through Wild Eyes · Which parts belong together?

**Keep the beta as the mobile base. Try one optional flock-led flight using V3's steering handoff.** Let the player call two companions, follow them to the river, then watch all three settle on one branch. Keep steering, flapping and landing available throughout. Leave food, timers and rewards out of Free Roam.

## The opening minute

| Public game | Beta | V3 preview |
| --- | --- | --- |
| [![Public cockatoo at the hillside](comparison/public-start.jpg)](comparison/public-start.jpg) | [![Beta starting view with Call](comparison/beta-start.jpg)](comparison/beta-start.jpg) | [![V3 in the canopy with first-time tips](comparison/v3-start.jpg)](comparison/v3-start.jpg) |
| The bird and the launch direction are easy to see. | The same start, now with an invitation to call. | The map gives context, though leaves crowd the first view and the tip card competes with the bird. |

| Beta after Call | V3 after Auto |
| --- | --- |
| [![All three cockatoos on a branch](comparison/beta-trio.jpg)](comparison/beta-trio.jpg) | [![Cockatoo approaching the gum nuts](comparison/v3-auto.jpg)](comparison/v3-auto.jpg) |
| Two companions approach in turn and the camera opens up. [Flying foxes hang underneath](beta-scenes/together-fox.jpg). | V3 chose gum nuts and showed the distance. The bird took off and approached the tree. Pressing the left arrow switched Auto off. |

## What to borrow

1. **Follow the flock.** V3's [autopilot](https://github.com/jktaruc/offline-games/blob/f82fb2d8d6f3e7cb928fe60171f12a0b2a72544c/through-wild-eyes-v3/js/autopilot.js) uses the same flight controls as the player. Offer **Follow** after the pair settles. Let a cockatoo lead from the hillside to the river, or a flying fox cross the water to another roost at dusk. Preserve the beta's quiet opening view and use one short prompt for the takeover gesture. A player who only wants to sit with the pair can ignore Follow.
2. **A reason to look around.** Borrow V3's [species senses](https://github.com/jktaruc/offline-games/blob/f82fb2d8d6f3e7cb928fe60171f12a0b2a72544c/through-wild-eyes-v3/js/senses.js) as brief cues. A cockatoo could spot a feeding group, a flying fox could pick up the scent of blossom at dusk and a duck could notice a sheltered patch of water. Test one at a time. Keep the cues optional and describe them as game interpretations.
3. **Better branch choices.** V3 [finds grip points on tree meshes](https://github.com/jktaruc/offline-games/blob/f82fb2d8d6f3e7cb928fe60171f12a0b2a72544c/through-wild-eyes-v3/js/sites.js). Use the idea to check branch width, clear approaches and unobstructed views in advance. Keep the beta's three known contacts for group landings. A seat for one bird may have no room for two more.
4. **Photo mode.** V3 offers a camera and capture button. A hide-controls option on the beta's group view would make a flock portrait possible with the tablet's screenshot gesture.

## What stays separate

* The [original](https://jktaruc.github.io/offline-games/through-wild-eyes/) and [beta](https://jktaruc.github.io/offline-games/through-wild-eyes-beta/) share the V2 landscape. The original only offers Duck in Free Roam and Living World. The beta supports all three species in all five modes, including Duck Life Story. Keep its controls, progression and low graphics path.
* The [V3 preview](https://jktaruc.github.io/offline-games/through-wild-eyes-v3/?q=low) has seven species and extends the river into the city. It has separate stories and a Life Story system for cockatoos and flying foxes. Its 3D renderer requires WebGL 2. Beta also supports compatible WebGL 1 devices. Keep V3 available to evaluate richer habitat and animal behaviour independently.
* Public and beta saves use `through-wild-eyes.v2` and `through-wild-eyes-beta.v2`. V3 uses `twe-v3-save` with schema 5. Keep those stores and service worker scopes isolated. V3 activates updates immediately and tolerates missing files during caching. Retain the beta's verified asset list and save-before-activation flow.

## Rendering evidence

Chromium with software WebGL, fresh touch contexts, 1024 × 768 CSS pixels, device scale factor 1, Low. Same revision [f82fb2d](https://github.com/jktaruc/offline-games/tree/f82fb2d8d6f3e7cb928fe60171f12a0b2a72544c), local HTTP server, service workers blocked for the comparison. Each game used its own default Free Roam cockatoo camera and starting location. These are individual frames with different scenery and internal resolutions. V3 adjusted resolution during the run. They measure workload only. They cannot predict relative frame rates on an iPad.

| Frame | Drawing buffer | Draw calls | Triangles |
| --- | ---: | ---: | ---: |
| Public | 559 × 419 | 29 | 117,610 |
| Beta | 559 × 419 | 30 | 119,922 |
| Beta after Call | 559 × 419 | 46 | 129,383 |
| V3 | 870 × 652 | 134 | 316,454 |
| V3 during Auto approach | 563 × 422 | 110 | 313,216 |

For offline storage the beta release tool totals 3.14 MB across 47 assets. V3's manifest paths plus HTML and the park manifest total 13.40 MB across 135 local files. These are uncompressed file sizes on disk, unrelated to how much data is required before first flight.

## Test before expanding

Try the same short flight manually and with the optional lead bird. Check that steering returns control on the next simulation step, looking around leaves the flight running, and all three animals land within view. Repeat on Low in portrait and landscape, including offline, and compare ten minutes of frame pacing and heat on an actual iPad mini 4. Ask players whether they noticed more of the river and whether taking back control was obvious. No playtest preference or physical-device result has been established.

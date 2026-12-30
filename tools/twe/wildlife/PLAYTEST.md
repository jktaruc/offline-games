# Seven-animal playtest · Camera, photographs and tree hollows

[Play the combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=18624fe433978a78b5c2392ae2a802ec43292191) · [Previous visibility pass](VISIBILITY.md) · [Field references](FIELD-REVIEW.md)

Source branch `feature/wildlife-playtest` starts at `4c8b9ca2a2381753e8a0f518733b2169ff67b16f`. The previous preview was `c66fa52a50` at `cb7d047385b0eccfc59e99ef436ca841803257c7`. The revised source build is `d8c7930a5f`. The isolated Pages build is `cef81f33b3` at `18624fe433978a78b5c2392ae2a802ec43292191`.

## Playable animals in the combined preview

Only the grey-headed flying fox and sulphur-crested cockatoo are selectable on Pages. The Pacific black duck, Australian white ibis, common brushtail possum, eastern water dragon and laughing kookaburra remain in the park as background wildlife. Their records and natural history entries are retained. Their motion still needs review. No species has received visual approval from an automated check.

The launch buttons, Guided Tour, animal menu, Sandbox and Daily Challenge use the same list. Older saves that name an unavailable animal open with the cockatoo. A stale species link cannot override a valid selection. Attempting to start an unavailable challenge leaves the active mode intact. Daily scores earned for a different species on the same day are kept separately, and either medal counts toward the streak.

Preview staging in `tools/twe/visual-overhaul.py` sets the list before versioning. There is no URL override. To test the other five locally, stage with `--all-species` in a separate checkout or use the private Wildlife Lab. The complete local staging build is `76e8188258`. The camera pairs and timings below compare the earlier published build to the unrestricted camera and den fixes in local candidate `c06be3a2df`, before the public roster was narrowed. They are development measurements, not seven public player choices.

## Camera and photography

Open Free Roam, select an animal, press V for animal-eye view and then P for Photo mode. The old camera moved outside the subject but stopped pose updates while the first-person mask was still active. Six playable animals vanished from their own photographs. On the eastern water dragon the head stayed hidden. A flying fox could be particularly misleading because the background colony was still present.

The revised transition rebuilds the active pose once with zero elapsed time, including the flying fox membrane. Orbit and zoom remain available while world and animal time are frozen. Camera cycling and first-person shortcuts leave the frozen view intact. Exit with the Photo control, P or Escape. Changing species closes the frozen view. Captures retain the original animal's name across asynchronous encoding. The game releases the temporary PNG URL after 30 seconds to give mobile browsers time to start the download.

The camera now starts at the selected animal instead of flying across unrelated parts of the park. It resets the previous animal's chase and landing adjustments and keeps the user's zoom and pitch. Normal same-animal flight and landing transitions still blend. Inactive rigs retain their state in the species cache but leave the rendered scene. Returning reuses the same model without rebuilding its mesh. This avoids work updating world transforms on hidden joints. It does not free the cached models.

## Hollow and nest rendering

Previously, collars and openings could be rendered after their trunk had switched to a distant tree image. The revised implementation observes the existing detailed and simplified bark instance lists, including capacity fallbacks. Only changed lists need a new membership check. The original near and far collars still fit the respective tree meshes. Termite mounds retain their authored geometry. Nestlings follow the corresponding opening even if they hatch between tree updates.

No site was deleted. AI, food, nesting, collision, navigation and save data still use the same coordinates. In a Low preset run with 13 sites and seven starting cameras, 64 unsupported draws fell to zero. Those are submissions of individual meshes, including separate rims and openings. They are not counts of animals or visible pixels. The two draws for the near possum den were retained. The grip tests include 120 real hollow placements at each detail level, absent trunks, hatching without a batch update and replacement by another tree of the same type.

## Results

Camera distance is measured after the first simulation step of a switch, before applying any matching camera for screenshots. Photo counts are visible meshes in the chosen player rig. Free Roam frame measurements are separate samples.

| Animal | First update distance (m) | Photo meshes | Scene draws | Median frame (ms) | Heap (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flying fox | 439.05 → 0.87 | 0 → 5 | 37 → 36 | 687.15 → 646.90 | 68.4 → 68.1 |
| Cockatoo | 243.90 → 1.48 | 0 → 11 | 142 → 122 | 981.95 → 966.75 | 69.0 → 69.0 |
| Duck | 73.95 → 1.44 | 0 → 7 | 92 → 78 | 420.35 → 439.30 | 70.0 → 70.2 |
| Ibis | 76.72 → 2.05 | 0 → 11 | 144 → 128 | 381.70 → 395.20 | 71.4 → 71.4 |
| Possum | 198.66 → 1.24 | 0 → 5 | 244 → 232 | 577.45 → 570.10 | 72.3 → 72.3 |
| Water dragon | 58.22 → 0.30 | 15 → 19 | 53 → 53 | 300.70 → 331.05 | 72.5 → 72.5 |
| Kookaburra | 39.66 → 1.33 | 0 → 12 | 150 → 148 | 1,266.80 → 1,420.35 | 73.6 → 73.5 |

The separate cached-switch test cycles all seven animals, then measures 15 camera updates per switch. It excludes the selection call, including the new immediate camera placement, as well as loading and drawing. Each run covers a total of 105 updates. After two warmups the median of 11 runs changed from 10.40 to 7.80 ms. Camera queries returned 6,214 tree candidates before and 45 after, counting repeated results. Peak query radius changed from 641.89 to 4.86 m. A full scene transform update previously visited 188–226 nodes in inactive rigs after cycling the roster. The revised scene visited none.

Including the full selection call and immediate placement each time, the median for seven cached switches and their next 105 camera updates was 68.80 → 35.90 ms. These two additional runs used the same warmups and sample count. The tight loop also produced isolated stalls up to 1421.10 ms before and 8035.40 ms after, so the median cannot establish smooth sustained switching. No frame was drawn inside the measurement loop. The full selection and camera queries returned 6,214 → 48 tree candidates.

The matched scene run uses Chromium with SwiftShader on localhost, Low, a 1024 × 768 tablet viewport and a 655 × 491 drawing buffer. Each animal has 12 timed frames per build with synchronous pixel readback. The frame distribution pools 84 samples per build. Other aggregate rows take the median across the seven views. Draw counts come from the final sampled frame per start.

| Metric | Previous → revised |
| --- | ---: |
| Median frame time (ms) | 577.45 → 570.10 |
| Mean frame time (ms) | 668.84 → 684.68 |
| Maximum frame time (ms) | 1,467.90 → 1,559.40 |
| GL timer per frame (ms) | 587.05 → 591.21 |
| GPU process CPU cores | 3.93 → 3.92 |
| Draw calls | 142 → 122 |
| Triangles | 322,798 → 319,238 |
| JS heap (MiB) | 71.4 → 71.4 |
| Geometries | 220 → 204 |
| Textures | 40 → 40 |
| Sum of scene draws in the seven views | 862 → 797 |
| Start signal (ms) | 4,020 → 4,242 |
| Start through pixel readback (ms) | 11,882 → 11,642 |
| Resource entries at readback | 117 → 117 |
| Transferred resource bytes | 6,379,344 → 6,381,818 |

Startup used four fresh contexts per build, alternating the order and blocking service workers. Transferred bytes exclude the main navigation. The heap excludes native and GPU memory. GPU process CPU time per wall second and software GL timing reflect SwiftShader on this host. Small changes in these samples cannot establish sustained hardware improvement.

### Frame times with the order reversed

The table above measured the previous preview first. Because some scenes slowed down in that run, the next run measured the revised build first, using the same seven cameras. Each combined median pools 24 frames for one animal. The final row pools all 168 frames per build.

| View | Reverse pass (ms) | Both passes combined (ms) |
| --- | ---: | ---: |
| Flying fox | 640.00 → 607.00 | 658.60 → 628.40 |
| Cockatoo | 1004.35 → 1016.20 | 987.45 → 1001.10 |
| Duck | 411.45 → 467.30 | 416.20 → 451.50 |
| Ibis | 355.00 → 396.45 | 370.40 → 396.45 |
| Possum | 533.40 → 579.80 | 569.25 → 577.20 |
| Water dragon | 298.35 → 324.10 | 299.75 → 327.00 |
| Kookaburra | 1279.60 → 1278.25 | 1266.80 → 1309.10 |
| Overall | 533.40 → 569.75 | 569.25 → 569.75 |

The reverse pass recorded 862 → 798 draw calls across the seven scenes. The two passes illustrate run-to-run variation in software rendering. They cannot establish a device frame rate.

## Regression coverage

- Run `tests/through-wild-eyes-definitive/wildlife-roster.cjs` on the featured build to exercise a legacy save, unavailable species link, both launch tabs, stale requests, NPC populations, Sandbox, retry and same-day record separation.
- Run `tests/through-wild-eyes-definitive/wildlife-camera.cjs` using Playwright with `RONIN_URL` set to the origin serving the local full roster. Pass `--featured` to that test and to `wildlife-webkit.py` on the restricted preview. Set `SHOTS` to keep the seven downloaded PNGs and the state log. It uses actual animal menu taps, keyboard shortcuts, capture and exit controls, a rotated viewport and a cached return. It checks that only the current cached player root is in the scene.
- Run `tests/through-wild-eyes-definitive/wildlife-grip.mjs` with Node to check branch and ground support, both sets of tree meshes, membership, chick visibility, roost clearance and sparse branches.
- The scripted gameplay run samples 55 states covering seven species. It uses actions and a controlled setup for repeatable takeoffs, landings and water entry. An additional test enters animal-eye view and Photo mode during flight for the five flying species and ground travel for the possum and water dragon, then orbits by touch and resumes play. The separate regression matrix covers 64 species and mode combinations. Additional checks exercise the river, Guided Tours and replay, two-touch controls, the Lab, saved progress, namespace isolation, prior-worker upgrade and warm offline play.
- The earlier Lab baseline and the original production scenery baseline are separate from this pass. The photo pairs and main performance table compare the previous and current combined previews with matched cameras. The fall in draw calls is for the measured scenes and does not imply the same saving from every viewpoint.

The featured build passed the old duck save and link checks in Chromium. It spawned the five background species and kept their records after the challenge and retry. Tests covering 4,704 updates of 14 NPCs across seven views found no one-frame flashes, hidden pose calculations or stale returns. The WebKit run verified the two available animal choices, a flying fox launch, input release on rotation and offline relaunch from a duck link with the previous flying fox selected.

## Integration and limits

The roster also affects the launch UI in `index.html`, `js/species.js`, `js/hud.js` and the preview builder. The camera and den changes are in `js/camera.js`, `js/game.js`, `js/movement.js`, `js/kookaburras.js` and `js/ronin-wildlife/den.js`. Reconcile any concurrent changes to species selection, simulation timing, photo capture and post-tree updates before regenerating the normal versioned imports and manifests. Keep the hook after the tree batches update. No changes are required in the vegetation module. If a tree provider has no instance data, the existing visible fallback applies.

Only the combined preview path changes on Pages. There are no new third-party assets, licences, online dependencies, controls, save keys or service-worker policies. The private Lab stays out of the public build.

Targets iPad mini 4; physical-device testing pending. Linux WebKit 26.5 and Chromium with SwiftShader are automated software checks. Verify native Share or Downloads behaviour, repeated captures, Safari memory pressure, thermal throttling, gestures after rotation, offline relaunch and sustained frame times on actual iOS and Android hardware. Neither a physical GPU utilisation percentage nor a 30 or 60 FPS hardware result is available.

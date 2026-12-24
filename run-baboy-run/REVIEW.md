# Fiesta Physics development log

## 0 · Baseline at 0eec840

Reviewed the six runtime files, bundled Three r128 API, embedded shared input and repository publication rules. Chromium / SwiftShader, 390×844 touch emulation, DPR 1, 19 requestAnimationFrame intervals during play averaged 2.31 FPS with 13,508,477 bytes used JS heap. No hardware inference. Start, keyboard turn, touch dash, rotate to 844×390, pause, resume and wait for grip succeeded. Long frames cap game time at 100 ms, so the timer lags under overload. Screenshots supplied separately.

1. Replace overlapping ellipsoids, stiff diagonal swing and floating feet with an original weighted surface and distance-driven foot contact. Inspect first. Then fit reusable adult skeletons and clothing.
2. Keep the fixed 60 Hz loop. Replace planar clamping, radius grabs, proximity knockdowns and whole-body tilts with constrained contacts, articulated falls and recovery. Keep mud traction and pooled particles. Distinguish catchers beyond flanking offsets. Existing 3–7 ramp at 10/22/34/46 seconds and 2.6 s escape window are useful starting points.
3. Preserve drag, simultaneous tap, keyboard and reset handlers. Add settings, address landscape scale and grip occlusion. The wide static camera, overexposure and hundreds of crowd meshes hurt readability. Batch scenery and test load before release.
4. Preserve Canvas, ronin-baboy-best-v1 (seconds, dodges), subdirectory and isolated ronin-baboy- caches. Test an update from v1.1-input2. Existing manifest has no icons. Keep main unchanged pending release tests.

Three already works. Use GLB for shared skinning, Rapier for constraints and a pinned JS bundler for local modules with flat static output. A full TypeScript/Vite port adds churn to working JS and generated mobile HTML with little benefit here. Keep input sync independent of builds.

## 1 · Biik

Original signed-distance skin, weighted 18-joint GLB, spline details and cloven toes. Four orthographic views and successive trot frames reviewed in Chromium. Corrected inverted surface winding, lower leg offsets and ear silhouette. 15,022 triangles including eyes. Procedural gait with stance/swing, breathing, ears, tail, belly, lean, slide, struggle and celebration. Level ground only. Extreme turns and sprint transitions still need play inspection. Next, fit four humans.

## 2 · Contestants

Four original adult profiles with a shared 15-bone layout, weighted elbows, shoulders, knees and hips, individual fingers, hair, facial features and shoes. Two full-body and close-up passes caught scalp and shoulder clipping. 7,818–8,162 triangles each. Faces and cloth are stylised. Gameplay-distance motion and contact need review after integration. Next step is to use rest joint locations to align the physical bodies.

## 3–5 · Physics, falls and holds

Rapier 60 Hz, locked controller capsules, CCD, walls, buckets, separate contact masks, 13-body limited-hinge dolls, four active or recovering at most. Controller momentum seeds each fall. Spring grip follows a directional hand envelope after telegraphing. Originally the pig could pass through runners to prevent wedging. The preview correction below supersedes this behaviour. Tests cover repeated joint gap and disposal, survival clock and ramp, dash, hold, escape, capture and recovery. Hands share forearm colliders. No independent wrist simulation or full upper-body partial ragdoll yet. Next check visual pose matching, mud and pileups.

## 6 · Mud and props

Pooled particles, pooled instanced prints, wet highlights, dirt shader and traction. Three lightweight buckets use dynamic bodies. Tested dry braking against mud and forced an unstable pivot. Dirt is a procedural mask, puddle contact an ellipse. Next validate the edge of the drawn puddle against the gameplay boundary.

## 7 · Barrio

Reused huts, stalls and bamboo. Added palms, seating, signs, instanced reactive spectators and two local effects. Reviewed both camera orientations. The spectators share four base meshes and a simplified clap pose. Building variety, ambient occlusion and crowd reactions still need art review.

## 8 · Pursuit

Four sets of reaction times, lead, steering errors, acceleration, balance and dive speeds. Three initial contestants with four delayed arrivals. Simulated two divers hitting, a third tripping over them, a failed reach with forward travel and an unsafe mud turn. Trips have a nine-tick supported pelvis before full release. Deliberate passes behind a diver did not trigger the spring. Next play-balance interception and group escapes over many sessions.

## 9 · Touch

Kept the shared binder and per-game preferences. Added handedness, joystick radius, sensitivity, text, vibration, shake, sound and graphics settings. The same action button switches to Wiggle. Tested Chromium CDP drag plus second contact, release, cancel, rotation event, pinch, rapid taps, simulated touch context menu, blur, simulated hidden tab, native settings scrolling, keyboard control and an iframe. All 49 synchronized entry points pass. No physical Safari, Android, installed PWA or itch tests. Verify OS interruptions, real long presses and safe areas next.

## 10 · Presentation

Perspective follow, directional markers, foreground fade, ground shadows, reaction kick and a piglet menu close-up. Visual review caught duplicate branding, a headband seam and no-WebGL scope errors. Fixed these and repeated the checks. Close pileups can still cover a limb or the pig. Test shadow quality on mobile next.

## 11 · Survival

Kept the original seconds and dodges key. Added falls, near misses, escapes, chains, score and an immediate restart. Tested record ties and 3,600 ticks to victory under forced safety. No saved highlight replay. A chain counts falls within 680 ms, not proven causal links.

## 12 · Performance

One Chromium SwiftShader 390×844 candidate run measured 4.67 FPS over 19 intervals, 34,832,150 bytes JS heap and 7.14 seconds to the ready check. Earlier iterations ranged from 2.21 to 5.97 FPS with varying concurrent load. Heap excludes GPU and other native allocations. The 844×390 low-quality four-doll scene with splashes measured 9.62 FPS over 25 intervals, 59 draws and 133,984 triangles. No hardware GPU timings. Node measurements for 1,680 full simulation ticks in four-doll pileups gave p50 0.60 ms and p95 1.65 ms in one run. The real-time loop caps catch-up at six ticks. Very slow rendering extends the round in wall time.

Low-detail runners, batched scenery, instanced crowd, pooled effects and adaptive resolution are enabled. The 30/60 FPS targets have not been demonstrated. Profile mobile GPU and CPU times, sustained load, joint softness, long-run memory and thermal throttling next.

## 13 · Regression checks

Eight Node cases across four files, including an actual GLB stance check at three speeds. Repeated resets in 24 stress runs returned to eight rigid bodies and no joints. This is a resource count check, not a heap leak proof. Chromium automation exercised both renderers from a subdirectory with cold and cached launches, including a cache-busting query. The separate worker test upgraded from the original worker while keeping a neighbour cache and legacy record. Rapier emits an upstream initialization deprecation warning. Visual inspection used browser screenshots and fixed-step frames. No independent human or hardware playtest.

## 14 · Release decision

Keep the existing Pages build. This development candidate still needs physical device performance checks and art/animation acceptance, especially shoulders, hand contact, simultaneous falls and getting up. Hinge shoulders, simplified elbow targeting, and the occasional intersection during recovery are known limitations. No main push or production workflow was requested from GitHub by this branch. Once validated, follow AGENTS.md and verify the Pages run and exact deployed revision.

## Preview correction · Contacts, dash and surface

The original group masks allowed the pig through every contestant. In the straight-on test the centres approached within 0.022 arena units while running. The low, lengthwise capsule now meets the standing controller, falling limbs and the get-up controller. The same test keeps them at least 0.94 units apart. Escape protection affects grips, with pursuit yielding at close range. A hard hit interrupts thrust. An offset impact can carry the pig around the contestant.

The 0.48 second dash loads the hind legs, builds speed, limits turning during push-off and coasts back to a run. The sprint uses a staggered gallop, ear and tail motion and rear hoof kick-up. A single filtered, arena-sized map replaces the repeated grain and overlaid reflective geometry. The Canvas renderer uses the same painted surface.

New tests cover straight and glancing impacts, standing and fallen contestants, get-up, steering during a burst and the loaded GLB at dash speed. Chromium checks cover both render paths. These are emulation and software rendering checks. Confirm motion and shimmer on a physical phone.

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

Rapier 60 Hz, locked controller capsules, CCD, walls, buckets, separate contact masks, 13-body limited-hinge dolls, four active or recovering at most. Controller momentum seeds each fall. Spring grip follows a directional hand envelope after telegraphing. The pig can pass through runners to prevent wedging. Tests cover repeated joint gap and disposal, survival clock and ramp, dash, hold, escape, capture and recovery. Hands share forearm colliders. No independent wrist simulation or full upper-body partial ragdoll yet. Next check visual pose matching, mud and pileups.

# Movement architecture

The V2 frame is metres east, up and south. Zero heading faces north. A shared Three.js scene supplies sampled height, structure clearance, branch tips, water floor and camera queries. Only the active species receives input. Resources and terrain remain independent of character selection.

1. Bind a species profile to its controller, rig factory, actions, rest pose, eye and chase offsets. Switch at a safe start. Avoid duplicate render loops or input subscriptions.
2. Sample a left steering vector, flap state, view drag and discrete actions. Split frames into equal steps at most 1/60 s, capping catch-up at 100 ms. Release controls on pause and focus loss.
3. Cockatoo trim exchanges speed and lift. A flying fox integrates thrust, pitch, gravity and quadratic drag with a drooping nose at low speed. Its launch loses height before the first lift. Both share clearance and soft turns at the corridor edges.
4. Find an endpoint by distance and facing. Fit a curved path over terrain, structures and the bridge. Slow near touchdown. Finish on the branch for a bird or underneath for a hanging mammal. Keep the resting contact stationary while animating the face and wings. Flapping breaks the approach.
5. Apply the rig and cameras from the same state. Hide the body in first person. Keep the horizon stable while hanging. Draw HUD markers using the final camera matrix.

## Acceptance

Fly from all 24 sites, cancel an assisted approach, reacquire a branch and check the final position within 1 cm of the configured contact. Test both aspects, both cameras, concurrent touch inputs, keyboard and repeated species changes. Compare equal input traces for initial vertical velocity, turn angle and glide. Test state transitions independently of GPU speed, then capture WebGL frames to detect mesh or camera faults. Ground clearance and branch contact constrain reference points. They cannot prove individual toe placement or full-body collision.

Future water movement needs depth, shoreline and surface velocity. Branch climbing needs a connected graph and multiple simultaneous contacts. Add these as independent motion solvers. Do not simulate them by retuning flight.

## Repeatable input comparison

The Chromium harness starts each at river branch 1 with the same heading, holds right and flap for one second and releases both for two seconds. Speed and rise are simulated world values. Steering and assistance are on default settings.

|Measurement|Cockatoo|Flying fox|
|---|---:|---:|
|Height change at 0.2 s|+0.858 m|−0.423 m|
|Horizontal speed at 1 s|10.57 m/s|5.73 m/s|
|Heading change at 1 s|1.00 rad|0.65 rad|
|Horizontal speed at 3 s|9.64 m/s|3.62 m/s|
|Vertical speed at 3 s|−1.24 m/s|−1.17 m/s|

Both species launch from every one of 24 starting branches. Each short flight must finish at the selected endpoint within 1 mm. The bird references the upper surface. The bat root lies 92 mm below that reference so its digits curl toward the underside. These are authored contact points. Grip success does not establish that every landing path avoids all foliage. The automated checks exercise two-finger steering, interrupted approaches, the altitude cap, a long return, dry ground and repeated switching.

## Phase 2 habitat contacts

The guide nominates an in-range food or rest branch for the existing approach controller. Water uses a separate destination on the same clearance curve. For the cockatoo the endpoint lies on dry ground beside the water. For the flying fox the controller skips the landing flare, passes 55 mm above the water plane and resumes flight at 6 m/s with a short boost. This represents skimming in play. Drinking is awarded only on arrival, and a flap cancels the approach. The water test checks the endpoint against the rendered height and verifies the fox gains altitude afterwards. While feeding, a short nod overlays the existing rig pose. Exact beak or tongue contact still needs close-up animation review.

## Phase 3 guidance and companions

A route can supply a target to the existing contact controller. A tap on a distant arrow steers along its bearing using the species’ normal bank and turn limits. Stick input, a target change or entering approach range releases that assistance. Altitude, gliding and final approach stay under player control. The route line and target arrow use the same 3D branch or shoreline point as the contact calculation.

After the meeting call, two companion rigs share geometry and material. Each uses a body, two shoulder pivots and two wrists. Offsets circle a perched animal and move ahead of the player in flight, with height clamped against the terrain, water and structures. The two birds have different wing phases and respond to turning and lag. Broader autonomous flock simulation belongs to a later phase.

## Wingbeat review

The original prototype cockatoo used negative X scale to reflect the feathers. Both shoulder groups still rotated in the same direction about Z, lifting one tip while lowering the other. The [local cockatoo rig](../cockatoo.js) now reflects the left shoulder’s sweep and stroke directly inside the pose function. The wrist already inherits the reflection. The original prototype is unchanged. A small trim difference during turns is intentional.

The [wing test](../tests/wings.test.js) compares mirrored wingtip coordinates in body space at 60 steps per second for three seconds. It also requires a measurable stroke so a frozen pose cannot pass. The cockatoo’s peak mismatch in straight powered flight fell from 705 mm to below 0.1 mm. At 0.45 radians of bank it fell from 699 to 32 mm. The flying fox measured below 0.1 mm straight and 39 mm banked. Both juvenile variants met the same thresholds. Both flock birds passed separately. Individual birds keep different rhythms.

The [slow-motion check](benchmark/wingbeat.mp4) shows the flying fox, then the cockatoo. Each rendered frame represents 1/60 s and plays back at 12 fps. The [regular speed sequence](benchmark/flight.mp4) includes gliding, banking and landing.

## Family framing

The shared branch has a second foot contact 0.41 m back along its horizontal tip. The third-person camera eases toward the midpoint and moves back while mother or father and young share that branch. On departure the view returns to the player. First person retains the animal’s eye position. In flight the young animal is farther to one side in landscape so the objective stays readable. See the [perched pair](benchmark/progress-cockatoo-family.jpg) and [flying pair](benchmark/progress-fox-pair.jpg). A follower checks ground and roof height but can pass through leaves.

## Wildlife model review before Phase 5

[Previous and updated close-ups](benchmark/comparison.jpg) use the same camera positions and render size. The [fixed model views](benchmark/models.jpg) show the adult cockatoo, juvenile cockatoo, adult flying fox, juvenile flying fox and flock model in order. The first four rows pair the resting pose and face with a view of the open wings. The last row shows one of the two flock birds. These are game renders with a plain backdrop. See the [bird on a branch](benchmark/cockatoo-contact.jpg) and [hanging flying fox](benchmark/fox-contact.jpg) for actual park lighting.

The new meshes use hand-authored cross sections and surface coordinates. Each eye, ear, mandible and toe has depth. The atlas follows the surfaces as the animal turns. The material applies a different lighting response to keratin, eyes, feathers, hair and membrane. A neutral texture and vertex colours keep the mesh visible if the local atlas is slow to decode. The two resting cameras move closer and turn toward the face. Flight mechanics, branch targets and first-person controls retain their existing parameters.

The cockatoo has a tapered breast, layered folded feathers, staggered coverts, a curved bill and four toes on each foot. Its crest responds to the transition between rest and flight. The flying fox has a shaped muzzle, prominent eyes, cupped ears, a tufted mantle, folded membrane pleats and wrist claws. The flying fox folds its membranes around the rib cage, keeping its hands and fingers attached to the same surface as it drops from a roost. Eye movement is stylised. Individual lashes and full eyelid contact are outside this pass. The flock keeps five surfaces per bird with more distinct outer feathers.

Life Story starts with a juvenile. The bird has a shorter bill, tail and crest, and the fox has a shorter muzzle and muted mantle. The first independent chapter changes the player to the mature rig during the existing time skip. The young model then serves as a child on the family branch, scaling up on the first shared flight. Restored sessions choose the appropriate model from the saved stage. Growth and care are stylised. The art does not represent measured anatomy at a specific age.

[Fixed-angle checks](../tests/models.py) test rendered surfaces and geometry budgets. [Browser checks](../tests/progression.py) verify that the juvenile appears first, the adult replaces it, both are visible at the family branch and only one remains when restarting. The rules for sight, feeding, movement and assisted landing have stayed the same. Feet still use authored contact points, without individual toe collision or perfect claw conformance to all branch angles.

## Phase 6 water contact

The [duck profile](../species.js) supplies an air controller tuned for faster sustained flight and a slower bank response. [Motion](../motion.js) retains the shared input, flight envelope, camera and terrain-clearing approach. [River](../river.js) owns water contact, assisted paddling, feeding and the take-off run. [Duck](../duck.js) animates a separate rig. The earlier cockatoo model, texture and pose timing are unchanged.

- Swimming follows the same −0.4 m plane as the V2 water shader. The swim test samples the rendered height triangles at the centre and four offsets, leaving room at the bank. The duck can swim under the footbridge. If no clear runway exists, the game asks the player to paddle into open water.
- Forward thrust tends to 2.34 m/s with weaker reverse and a small eastward drift while paddling. Releasing the stick decays forward speed. Assisted steering heads for the nearest available bed. It stops at an obstructing bank. The player can steer around the bend or fly.
- Take-off scans a fan of headings over nine metres and accelerates on the surface for 0.97 s before transferring velocity into flight. One phase drives both wings, with flex at each wrist. Webbed feet alternate. Bank and pitch act on the torso. The first-person horizon stays above the surface while dabbling.
- Landing searches for water with four metres of clear final approach and falls back to a wider search when inland. The wing flare, speed decay, transient ripple and synthesised splash signal contact. The wake follows the duck's current orientation. Drift, water displacement and reflections are simplified.
- [Unit cases](../tests/duck.test.js) use the V2 relief tile to exercise five starts and 64 approaches. [Playwright](../tests/river.py) exercises swimming, reloading, both cameras, the footbridge, turning assistance, aborted landings and species switches. Fixed Chromium views compare the character region at swim, feed, run and glide. Regenerate with `python tests/river.py chromium --update` after review. [Recording script](../tests/duck_video.py) samples the actual controller at 15 fps with a fixed physics clock. Playback speed does not measure device frame rate.

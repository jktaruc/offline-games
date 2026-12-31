# Wild Skies and Predators & Danger

Wild Skies and the two new predators extend [One Park and Dynamic Encounters](one-park-encounters.md) in the Visual Overhaul game. The sulphur-crested cockatoo and grey-headed flying fox share park conditions. The camera, warning reactions, calls and glide characteristics follow the active species.

## Find lift and escape from danger

In Free Roam with Auto off, open **Menu → Field guide → Wild skies & danger**. Both species can try each activity.

- Choose **Find rising air** to track the nearest useful column from the current position. Reach the rising leaves above a clearing or the river. Release Flap and turn gently to stay in the lift. A positive number shows the height gained in metres during that glide. Warm updrafts fade as the park cools. River updrafts can last after dark.
- Choose **Cat near the tree** to start on the ground. Hold Take off and climb. The flying fox needs the sustained press. On the ground, a cat stalks, then rushes. Take flight before it gets too close.
- Choose **Raptor flyby** to start in the air. Bank out of the flight line or slip under cover. A raptor commits to its original approach. Watch for the turn before the dive.
- During an approach, **Warn** calls to nearby birds. It does not end the pursuit. An ordinary visit, search or family task keeps its existing controls.

Practice moves the player to a clear site and uses the chase camera. The player stays where the exercise ends. An unplanned encounter never moves the player or selects a different camera. Free Roam keeps roaming predators off until enabled. Survival enables them automatically. A close call in Survival takes up to 9 energy and 12 safety once. The normal safety meter also responds to nearby danger. A practice run never charges that cost.

## Simulation boundaries

The flight motor applies air velocity to displacement. Player input still sets the bird or bat's airspeed. A dive cuts through lift and flapping still has its usual cost. Only an unpowered glide can set a height record. Crown cover and the nearby lee reduce wind. Ground contact, perching, assisted landings, autopilot and scheduled routes keep their previous motion. The **Wild skies** switch restores ordinary wind and disables lift guidance.

The game checks 21 candidate lawn sites and 10 river sites against the loaded park geometry. The field guide considers daylight, weather and the active species' natural sink rate. The seed effect uses one instanced batch with 48 slots at low detail and 81 otherwise. Reduced motion holds its paths still. The two predator rigs are created on demand and reused. A warning uses the current task card and Call button. Only one predator can approach at a time.

After the initial grace period, exposure on clear grass can attract a cat and open flight in daylight or twilight can attract a raptor. Predators yield to severe weather, urgent needs, active family work and nearby encounters. Pausing or taking a photo freezes a pursuit. Switching animals, modes or autopilot clears it. An escape ends with a retreat and a cooldown.

Schema 5 and the Visual Overhaul save key and cache scope stay unchanged. The settings are wildAir and roamingPredators. The species record under wild.sky stores version 1 counts for practice runs, escapes by predator, close calls and the best rise in decimetres. Live actors, paths, alerts and pursuit timers are transient. A future record version is preserved.

## Repeat the playtest

Run from the source checkout with Bash, Node 24, Python 3, Playwright, Chromium, WebKit and Pillow. Each output directory must be new.

```bash
d=through-wild-eyes-visual-overhaul
out=$(mktemp -d)
python3 tools/twe/build_visual_living.py --out "$out/preview"
node --test --test-concurrency=3 tests/"$d"/*.test.mjs "$d"/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
python3 "tests/$d/browser/skies.py" "$out/preview" "$out/mobile" --reuse-reflection --offline
python3 "tests/$d/browser/skies.py" "$out/preview" "$out/tablet" --reuse-reflection --webkit --tablet --painted
python3 "tests/$d/browser/skies.py" "$out/preview" "$out/survival" --reuse-reflection --survival
python3 "tests/$d/browser/encounters.py" "$out/preview" "$out/neighbours" --reuse-reflection --offline
```

The browser pilot uses touch for menus and action buttons and scripted stick and hold input for steering. It advances simulated time in controlled steps at low detail, reusing water reflections. The Survival check sets the initial position on an open lawn, then waits for the normal scheduler. The WebKit capture check redraws the same simulation state before reading the colour buffer. Recheck sustained speed, gestures and sound on real phones and tablets. Targets iPad mini 4. Physical-device testing pending.

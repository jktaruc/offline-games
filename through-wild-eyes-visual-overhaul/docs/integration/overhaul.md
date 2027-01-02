# Through Wild Eyes · Combined Visual Overhaul

This edition brings the two flyers into one game in `through-wild-eyes-visual-overhaul/`. It uses the existing shared park files, visual models, family animations, habitat, controls and save key. Start in **Free Roam** with **Auto** off. In **Menu → Field guide**, select an entry in **Find an activity** and tap **Show**. The guide scrolls to that section and opens it. Choosing a section never starts an activity or changes the player's position.

## Watch a flock

Select **Wildlife Documentaries**, then choose the cockatoo or flying fox. Each film has twelve half-minute chapters at normal speed. Look for three animals on the opening branch. Watch for an answering bow or stretch before the group takes off. With **CC on**, the caption counts nearby companions in the shot, including your animal. A landing, turn or change of camera can move a companion out of view.

Tap the picture for speed, pause and ten-second replay. **Take control** ends the group shot and hands you the controls. You can resume or exit the film. The final screen offers a repeat or Free Roam with autopilot. The two companions leave without changing your family history or eating your food.

## Compare what each animal sees

Tap **Vision** or press **G** in an adventure, in Free Roam or during a documentary. For a close look at a cockatoo, pause **Familiar voices** and switch between the two views. The film stays paused. **UV on** means Cockatoo Vision is active. The view fades over about 0.4 seconds. Reduced motion makes the change immediate.

Violet and turquoise suggest UV patterns on feathers and leaves. Gold helps you pick out edible seeds and gum nuts against the grass. Nearby glints follow the remaining food and disappear during staged close-ups. **Look** still identifies food. Each animal remembers its own setting. Switch to the flying fox and choose **Vision**. With **Fox view** active, follow the silver edges of the branches, the sweep of a passing wing and the ripples below you. Look away from the city lights and give your eyes a moment to adjust. Tap **Sniff** to follow the scent of blossoms. Nearby flowering gums give off warm wisps that drift with the breeze. Reduced motion holds the wisps still.

Grey-headed flying foxes [use both sight and smell](https://environment.nsw.gov.au/resources/threatenedspecies/08506tsdsflyingfox.pdf) to navigate and find food. The blue and silver palette illustrates low-light vision. The warm glow is a visual cue for scent.

[Carvalho et al. (2011)](https://doi.org/10.1098/rspb.2010.1100) describe UV sensitivity in parrots and cockatoos. The game uses invented markings and visible colours to illustrate this sense on a screen. The patterns are artistic interpretations and the gold is a gameplay aid.

## Moving between branches

**Hop across** and **Climb across** look for a clear route and a free place for your feet. Two animals can share a branch if there is room. The control disappears during a crossing and when all routes are blocked. Look back to favour the branch you came from. When another animal arrives mid-move you can see your animal turn back, or take off if both ends are blocked. Only completed crossings count.

## Flying through the park

Look for gaps between the bridge piers and leave room under the deck. You can fly beneath a span where there is clearance. Buildings, railings, lamps, park furniture, trunks and substantial limbs can stop a flight. Leaves and fine twigs can brush your wings. If an animal takes your landing place on the approach, fly around and try another angle.

The movement checks follow the body between simulation steps. They use the roof map, height-bounded shapes for structures, bark geometry and approximate body sizes for nearby wildlife and visitors. The free-flight marker checks nearby approaches in order of preference. It can skip a branch that looks close but has another limb in the way. Branch transfers check the full arc and the landing again during movement.

For a regression check, run the collision tests in `tests/through-wild-eyes-visual-overhaul/` alongside the movement and vision suites. The bridge test checks each registered shape in isolation and in the park on Low and High. The branch browser test uses the touch controls and waits for space to reopen on a crowded perch. These tests cover body clearance. They do not measure individual feather, wingtip or camera intersections.

## What can I do here?

Open **Menu → Guide** for the activities below. The guided route is a hands-on food search. It progresses separately from the six-minute documentary.

| Guide entry | Try it |
| --- | --- |
| Guided route | Tap Look as a cockatoo or Sniff as a flying fox, reach a food source and learn a route. |
| Wild skies & danger | Follow the rising leaves to save energy, practise dodging a raptor or take off as a cat approaches. Practice moves you to a safe starting point and you stay where you finish. |
| One park & instincts | Visit the other animal, follow its call and greet it on a nearby branch. Try Immersive view. |
| Family flight & scouts | Fly to a feeding stop, share a portion and return home to teach the route. Send your scout to check another stop or follow a companion back. |
| Lost in the Storm | Call your missing companion, reach it and guide it to shelter. Resume the search later if needed. |
| Growing Up | Teach a youngster where to feed, watch a solo flight or fly as the youngster. Look for them after they leave home. |
| Living Wildlife | Watch another family go about its day. |
| Nearby encounters | Answer a lost neighbour, greet a visitor, guard a resting animal or share access to food. |
| Living habitat | Check the season, food supply and changes left by previous visits. When safe, rest until tomorrow to let the park recover. |
| Family tree | Explore relatives and inherited traits. Life Story advances generations. A practice family leaves that story intact. |
| World memory | Revisit known feeding areas, check recent warnings and see which animals you have helped. |

Leave a neighbour encounter to see the other activities again. Some activities use the same action button. Finish or pause the current trip, part company or recall a scout before beginning another. The main menu still offers Life Story, Flight Lab, Wildlife Career and the other existing modes.

## From a warning to a safer route

Free Roam keeps roaming predators optional. Survival includes them automatically. After either a close call or an escape in ordinary play, the animal remembers the location where the approach started. A warning applies within 32 metres for 24 game hours. A safe meal at an affected stop can clear it sooner. If the clock is stopped in Free Roam, turn on the time setting to let warnings age.

A cat affects ground feeding on lawns. A raptor can intercept flights to the ground or treetops. Scouts, family trips, growing youngsters and neighbours reuse the route checks that already read World memory. The field guide shows the animal's own warnings. Encounter practice, cancellations and interruptions leave no new warning. A scout gets credit only for what it observed.

## Build and repeat the checks

Run from the repository root in Bash with Python 3 and Node 24. Use a fresh temporary output directory. The builder stamps local module imports and prepares the service worker manifest. Keep both `parramatta-park-v3/` and `shared/ronin-parramatta/` beside the generated game. The [shared map](../../../shared/ronin-parramatta/README.md) owns the city geometry, static collisions and lighting. This game supplies the animal contact uniforms, flight steering, narration, replay clock and save data. The map source is included in the game build stamp. Rebuild after changing it.

```bash
d=through-wild-eyes-visual-overhaul
out=$(mktemp -d)
python3 tools/twe/build_visual_living.py --out "$out/preview"
node --import "./tests/$d/game-modules.mjs" --test --test-concurrency=3 tests/"$d"/*.test.mjs "$d"/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
```

The Node preload gives each game module one identity across the tests and the release imports that carry a cache version. The browser pilots require Python Playwright with Chromium, WebKit and Pillow. Use a new output directory for each run.

```bash
python3 "tests/$d/browser/run.py" "$out/preview" "$out/adventures" --suite adventures --reuse-reflection
python3 "tests/$d/browser/run.py" "$out/preview" "$out/mobile" --suite mobile --reuse-reflection
for pilot in skies park encounters
do
  python3 "tests/$d/browser/$pilot.py" "$out/preview" "$out/$pilot" --reuse-reflection --offline
done
python3 "tests/$d/browser/skies.py" "$out/preview" "$out/tablet" --reuse-reflection --webkit --tablet --painted
python3 "tests/$d/browser/skies.py" "$out/preview" "$out/survival" --reuse-reflection --survival
```

The build test follows imports from the game entry point and verifies the offline inventory. The pilots use touch actions, scripted steering and controlled simulation steps. The Survival pilot sets each starting position on a clear lawn, waits for the automatic encounter and checks the warning in both the guide and saved record. Screen captures use software rendering at low detail with reused water reflections. Check sustained frame rate, sound and real touch behaviour separately. Targets iPad mini 4. Physical-device testing pending.

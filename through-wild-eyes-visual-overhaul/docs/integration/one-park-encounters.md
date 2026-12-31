# One Park and Dynamic Encounters

The Visual Overhaul game combines [One Park](one-park.md) and [Dynamic Encounters](dynamic-encounters.md) for the sulphur-crested cockatoo and the grey-headed flying fox. The other playable animals have no new encounters or tracking options.

## Taking turns on the Call button

Use Free Roam with Auto off. In **Menu → Field guide**, open **Nearby encounters** and listen for a call. While helping a neighbour, toggle **Immersive view** under **One park · Wild instincts**. The map and markers disappear, but the current task and its action remain available. Finish the encounter or tap its card to leave before starting **Cross paths**.

Visit the other animal. After using Look or Sniff and calling back, let the greeting finish. Start another invitation. Check the task card, the target, and the Call button together. A neighbour should never take over while a family visit, search or first solo is in progress.

## What persists

Giving a portion to a neighbour changes the Free Roam food supply once. Switching species and reopening the game must keep that stock. Each species keeps its own encounter history. Greetings between the two species remain under Cross paths. Leaving a session ends the live invitation and its timers. The schema and save key are unchanged. Different browser origins keep separate saves.

## Repeating the checks

Run from the repository root in Bash with Node.js and Python 3. Browser checks need Playwright with Chromium and WebKit. Install Pillow for the WebKit frame checks. Use an empty temporary directory to avoid overwriting previous evidence.

```bash
d=through-wild-eyes-visual-overhaul
out=$(mktemp -d)
python3 tools/twe/build_visual_living.py --out "$out/preview"
node --test --test-concurrency=3 tests/"$d"/*.test.mjs "$d"/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
for test in encounters park
do
  python3 "tests/$d/browser/$test.py" "$out/preview" "$out/$test-phone" --reuse-reflection --offline
  python3 "tests/$d/browser/$test.py" "$out/preview" "$out/$test-tablet" --reuse-reflection --webkit --tablet --painted
done
```

The browser pilots use touch input and controlled simulation steps. The encounter pilot steers towards food using the flight stick. It checks each action and the saved portions, then checks landing and instruction clearance on consecutive frames. The park pilot checks both directions of travel, recognition, replies and the field guide. Chromium closes the server before reopening offline. The WebKit capture check samples WebGL without changing the simulation time.

These runs use low detail and reuse the water reflection. Check frame rate, audio, manual steering and sustained play separately on physical hardware.

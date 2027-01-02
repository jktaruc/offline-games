# Rehearsing the two adventures

The two-story station is the living Visual Overhaul edition. Keep the frozen flying-fox submission at `a-night-to-remember/fc26b4552b/play/` separate. A query parameter cannot pin an old version on Pages. The station QR takes visitors to the public game.

## Play a visit

Open the [two-story station](../?exhibit=1) or [feature Night alone](../?exhibit=1&single=1). Allow the park to finish loading. Check the build and offline status in Station info. Reopen with the venue network disconnected before admitting visitors.

**First visit**

Give a new visitor five seconds with the picker and opening scene before offering help. Ask which animal they are, what they are trying to do and what they would press first. Repeat with sound muted. Watch for hesitation before explaining the controls.

- **A Night to Remember** — Hold **Let go** to fly. Carry pollen between two flowering gums, follow the river to Powerhouse and find Mum back at camp. Wait for each meal to finish before flying on.
- **The Lost Feather** — Choose **Share** or **Keep** for the gumnut. Fly together, shelter from the storm, recognise Pip’s two taps and lead him home.

Each adventure has five marks above the objective. Gold shows the current milestone, mint shows completed ones. The heading and the next action change with the situation. Check that the visitor can tell when they have delivered pollen or found Pip. At the end, ask what made the trip matter. On a resumed visit the distance and time cover only the flight since returning.

Allow about five minutes of play for Night and two minutes for Pip, plus time to choose and learn the controls. These are pilot estimates. Time first-time visitors before planning queue capacity.

For setup, open `?exhibit=1&staff=1` and choose the reset interval before starting the first visit. The launch flag disappears and operator controls expire on start. This is an operator shortcut, so lock the address bar on the kiosk. One minute is the normal idle interval. Three minutes carries across visits. Off applies only to a supervised visit and resets to one minute at handoff. Use `?exhibit=1&staff=1&idle=0` to rehearse a supervised visit. Public links ignore `idle=0`.

A queued story can be changed or cancelled. The idle clock waits for launch. A held control, a guided flight making progress and a running documentary protect an active visit. When Guide is circling a landing or waiting for a visitor to act, the station can ask **Still playing?** after the selected interval. **Keep playing** resumes the visit. No response for 15 seconds returns to the picker.

Choose a story or documentary. Use Access & sound for the current visitor. Guide (O) can steer towards a target. Steer by hand to take control again. Keep responsibility for takeoff, landing, food, calls, looking for the feather and the decision to invite Pip home.

In a paused visit choose **Finish visit → Finish**. Check that a blank station returns, no sound continues and the next visitor gets the defaults. A personal save on the same origin must remain intact. On the regular site, a Cloud checkpoint maps to a safe step in Pip’s story. First Day, First Night and the flight record remain separate. Preserve explicit music opt-outs and newer slider changes.

## Automated checks

Run from the repository root with Python Playwright installed. Use an isolated browser profile. TWE_CHROMIUM can point to a local Chromium executable. Supply the previous audio package root in OLD, including its shared park folder. The station upgrade test runs its own local server and stops it before testing a guest reset and a personal return.

```sh
E=through-wild-eyes-visual-overhaul
B=tests/$E/browser
OUT=$(mktemp -d)
python3 tools/twe/build_visual_living.py --out "$OUT/current"
python3 "$B/station-upgrade.py" "$OLD" "$OUT/current"
python3 "$B/station.py" "$OUT/current" "$OUT/visits" --visits 2
python3 "$B/station.py" "$OUT/current" "$OUT/handoffs" --shell --visits 30
python3 "$B/river-play.py" "$OUT/current" "$OUT/night" --browser chromium --direct --touch --call --offline --replay
python3 "$B/river-play.py" "$OUT/current" "$OUT/pip" --browser chromium --direct --touch --feather --mute --offline --replay
```

The pilot uses visible prompts and real browser input. With `--offline` it waits for a controlling worker, closes the warm page, stops the server and checks both navigation and an uncached failed request. On a software renderer, `--draw-every N` can sample 3D draws while keeping the game clock, physics, controls and prompts running. Report that option with the results. Leave it off for performance and motion evaluation. For the alternate Pip path add `--keep --far`. Omit `--touch` for keyboard control.

For direct launch, start a loopback server in the built folder. Use a fresh URL without query parameters as URL. Both sound prompts must clear the objectives, status, toolbar and captions across the listed phone and tablet sizes, then respond to a tap.

```sh
python3 "$B/audio-layout.py" "$URL" "$OUT/fox-layout" --story night
python3 "$B/audio-layout.py" "$URL" "$OUT/pip-layout" --story pip
```

The geometry test pauses the opening scene. The worker upgrade test checks removal of a supervised reset setting on handoff. The shell test replaces the 3D engine to exercise visit boundaries. Recheck normal inactivity on the venue hardware at 60 seconds, including the 15-second warning, Keep playing, an unattended reset and a recovery after changing focus.

## Before exhibition

Run both stories, both documentaries, audio, muted play, large type, handedness, controller release, restart, power loss and offline recovery on the intended station. Rehearse 30 handoffs over two hours. Record real frame times, stalls, memory and sound before and after. Check the iPad mini 4 separately. Try ten cold and warm launches per station including a network disconnect. Note time to first sound, first controllable frame and the slowest handoff. Confirm Mum and Pip are identifiable in the room and with sound off. Check the view at standing and seated heights and scan the QR from visitor distance. Invite ten consenting first-time visitors per story, counting each person only on their first story. Keep results anonymous. Track first action within ten seconds, unassisted completion (at least eight per ten for each story), help, abandonment and handoff. Keep personal records and private QA media out of the published game.

## Personal menu check

The ordinary launch puts the two adventures first. Free Roam and Wildlife Documentaries choose what happens when the visitor selects a species below them. The adventure cards always start their named story. In the pause menu, check that **More modes** contains the other nine choices and that the selected flight is the only one marked. Returning to an active adventure should leave its progress intact. Try the station separately with a personal tab open.

Run `node tests/through-wild-eyes-visual-overhaul/browser/powerhouse-menu.cjs` with TWE_URL pointing to the local packaged game. This uses touch events with the real engine and samples individual rendered frames. Set TWE_SHOTS to an existing folder to inspect both openings.

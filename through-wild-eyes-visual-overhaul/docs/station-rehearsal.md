# Rehearsing the two adventures

This branch joins the two-story edition at `8129d71` with the audio release at `3feea10` through `7c6a1bf`. Keep the flying-fox submission at `ca9f0d7` (build `fc26b4552b`) and the public edition separate. A query parameter cannot pin an old version on Pages. The station QR takes visitors to the public game.

## Play a visit

Open the Visual Overhaul edition with `?exhibit=1` in a locally served build. Staff shows the build and cache status. Choose a story or documentary. Use Access & sound for the current visitor. Guide (O) can steer towards a target. Steer by hand to take control again. Keep responsibility for takeoff, landing, food, calls, looking for the feather and the decision to invite Pip home.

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

The geometry test pauses the opening scene. The worker upgrade test selects the staff idle-off option while shaders compile. The shell test replaces the 3D engine to exercise visit boundaries. Recheck normal inactivity on the venue hardware at 60 seconds, including the 15-second warning, Keep playing, an unattended reset and a recovery after changing focus.

## Before exhibition

Run both stories, both documentaries, audio, muted play, large type, handedness, controller release, restart, power loss and offline recovery on the intended station. Rehearse 30 handoffs over two hours. Record real frame times, stalls, memory and sound before and after. Check the iPad mini 4 separately. Invite ten consenting first-time visitors per story, counting each person only on their first story. Keep results anonymous. Track first action within ten seconds, unassisted completion (at least eight per ten for each story), help, abandonment and handoff. Keep personal records and private QA media out of the published game.

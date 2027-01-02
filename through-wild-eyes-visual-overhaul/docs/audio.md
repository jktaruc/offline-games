# Listening to the park

This edition combines both Powerhouse adventures with offline audio. The frozen Night submission at ca9f0d7c7c (build fc26b4552b) remains separate. Use a dedicated loopback port and a fresh browser profile for local tests.

Start with [A Night to Remember](../?mode=river&species=flyingfox&autostart=1). Wait for the family cue, answer with Call or R, then take off. A repeated recorded call at a fixed pitch identifies the mother on the return. The direction indicator also works in silence. The score enters once each at departure, pollen transfer between trees, the museum reveal and the reunion. Let a phrase finish and the environment takes over.

In [The Lost Feather](../?mode=story&species=cockatoo&adventure=lostFeather&autostart=1), share the gumnut with E or keep it with R. Tap Guide for steering help. Steer manually to take over. Fly together, choose a shelter and look for the feather with F. Call with R and wait for Pip’s two taps and the recorded reply. Perch together, answer, then invite Pip to fly home. The score follows the opening game, separation and return. A previous Cloud checkpoint resumes at the corresponding safe step with Pip. First Day retains a separate checkpoint. If an older save explicitly disabled dusk music, the upgraded music slider starts at zero unless a mixer value was already saved.

The [guest station](../?exhibit=1) offers both stories and documentaries. Access & sound controls music, voice, subtitles and mute for one visit. In the regular menu you can adjust all six volume sliders. The guest station resets between visitors. Its QR code points to the public edition for home play. See the [station rehearsal guide](station-rehearsal.md).

See the [recordings and permissions](../audio/credits.txt) and [spoken script and human recording guide](narration.md). The roles are fictional. The environmental recordings come from several locations and the close movement sounds include Foley. Behaviour-specific calls and recordings made in the park would be the most useful replacements.

## Signal path

The game creates a local Web Audio context in a trusted input handler. A first press can both unlock sound and operate the game. A failed unlock keeps Enable sound visible. Leaving the app silences sources and suspends the context. Returning attempts a resume, with another gesture available if required. A paused line resumes from its previous position while the same scene is still active. A scene change drops the old line. Replies from Mum, Pip and the flock pan relative to the current camera. Setting Master to zero survives both paths. The menu exposes Master, Music, Narration, Wildlife, Ambience and Effects. Wildlife uses the previous calls key.

At launch, ParkAudio prioritises the selected opening voice, call and score when enabled. Two decoders serve a queue of twelve. A delayed timer gets a fresh network deadline. Transient fetch failures get one shared retry. An opening cue must still fit the scene before it can play. The least recently used decoded samples are evicted first, with live sources pinned. The decoded cache limit is 26 MiB. That excludes decoder scratch space, browser internals and graphics. Up to sixteen sources share reusable gain and panning strips. MP3 buffers come from the build-specific cache. Only environmental beds loop. Ambient wildlife and one-shot effects have separate distance, timing and cooldown rules. During speech, music and the ambience buses fade to 34% of their settings. Wing strokes alternate Foley takes in groups with softer strokes between accents. A nearby priority call can interrupt speech without losing the displayed words. The lattice line begins during the approach. If a call interrupts it, the voice resumes at the interrupted position while the view remains relevant. Mum offers an extra bearing on the final bend if there was no recent exchange. A failed voice decode leaves the text available. No browser voice or remote playback service is needed.

## Acceptance checks

Serve the repository root on loopback port 8770. Run the following from this game directory with Playwright available and browsers installed. Set CHROME_BINARY to a Chromium binary if necessary.

```sh
node --import ../tests/through-wild-eyes-visual-overhaul/game-modules.mjs --test tests/*.mjs ../tests/through-wild-eyes-visual-overhaul/*.test.mjs
node tests/audio-browser.cjs chromium direct
node tests/audio-browser.cjs webkit menu
node tests/audio-browser.cjs chromium menu
node tests/audio-browser.cjs webkit direct
node tests/audio-soak.cjs
```

The browser suite uses real touch and keyboard input and samples PCM after the compressor. It pauses draws after startup, advances the simulation and accelerates movement between goals. The menu route steers using the cockatoo’s turn and climb prompts. The Night test places the animal at feeding and flight targets. Set TWE_CONTINUOUS=1 to also fly the entire river route offline using Guide, including every landing, the Powerhouse reveal, the delayed family reply, the saved win and a clean restart. Both routes check chapter selection, pan direction, mute, replay, pause, saved levels and offline audio. For WebKit runners where context offline mode also blocks workers, set TWE_OFFLINE_SWITCH to a local test-server endpoint that responds once and shuts down the server before navigation. No such endpoint ships with the game. The six-minute soak exercises the mixer and habitat logic independently of the renderer.

Before presenting, listen on venue speakers and headphones, verify the direction of each answer with the camera facing both ways, and ask a local listener to check the pronunciation of Parramatta. On a physical phone and iPad, install the web app, lock the screen mid-line, interrupt playback, switch apps, test silent mode, return from each interruption with Master at zero and above zero, and reopen offline in both orientations. Confirm that captions, volume sliders and flight controls remain reachable at larger text sizes.

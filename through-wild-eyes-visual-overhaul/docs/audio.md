# Listening to the park

The audio candidate builds on the Night story at 0f4978ef4b807d1818905da11076d7bbce0f449f. That commit and its 4279b63b9d manifest remain available independently. The audio candidate has its own manifest and versioned worker. A query string on Pages does not preserve an earlier deployment.

Start with [A Night to Remember](../?mode=river&species=flyingfox&autostart=1). Wait for the family cue, answer with Call or R, then take off. A repeated recorded call at a fixed pitch identifies the mother on the return. The direction indicator also works in silence. The score enters once each at departure, pollen transfer between trees, the museum reveal and the reunion. Let a phrase finish and the environment takes over.

In [The Lost Feather](../?mode=story&species=cockatoo&adventure=lostFeather&autostart=1), greet Cloud with Screech. Use Guide to help steer in flight. Take shelter, look for the feather, then call and listen for the delayed response. Follow the reply, greet Cloud on the branch and lead your friend back. The game stores this checkpoint separately from First Day. The three musical phrases follow the twig game, separation and return flight.

See the [recordings and permissions](../audio/credits.txt) and [spoken script and human recording guide](narration.md). The roles are fictional. The environmental recordings come from several locations and the close movement sounds include Foley. Behaviour-specific calls and recordings made in the park would be the most useful replacements.

## Signal path

The game creates a local Web Audio context in a trusted input handler. A first press can both unlock sound and operate the game. A failed unlock keeps Enable sound visible. Leaving the app silences sources and suspends the context. Returning attempts a resume, with another gesture available if required. Setting Master to zero survives both paths. The menu exposes Master, Music, Narration, Wildlife, Ambience and Effects. Wildlife uses the previous calls key.

ParkAudio decodes two files concurrently with a queue of twelve. The least recently used decoded samples are evicted first, with live sources pinned. The decoded cache limit is 26 MiB. That excludes decoder scratch space, browser internals and graphics. Up to sixteen sources share reusable gain and panning strips. MP3 buffers come from the build-specific cache. Only environmental beds loop. Ambient wildlife and one-shot effects have separate distance, timing and cooldown rules. During speech, music and the ambience buses fade to 34% of their settings. A nearby priority call can cancel speech without losing the displayed words. A failed voice decode leaves the text available. No browser voice or remote playback service is needed.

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

The browser suite uses real touch and keyboard input and samples PCM after the compressor. It pauses draws after startup, advances the simulation and accelerates movement between goals. The menu route uses the built-in guide. The Night test places the animal at feeding and flight targets. Both check chapter selection, pan direction, mute, replay, pause, saved levels and offline audio. For WebKit runners where context offline mode also blocks workers, set TWE_OFFLINE_SWITCH to a local test-server endpoint that responds once and shuts down the server before navigation. No such endpoint ships with the game. The six-minute soak exercises the mixer and habitat logic independently of the renderer.

Before presenting, listen on venue speakers and headphones, verify the direction of each answer with the camera facing both ways, and ask a local listener to check the pronunciation of Parramatta. On a physical phone and iPad, install the web app, lock the screen mid-line, interrupt playback, switch apps, test silent mode, return from each interruption with Master at zero and above zero, and reopen offline in both orientations. Confirm that captions, volume sliders and flight controls remain reachable at larger text sizes.

# Through Wild Eyes · Phase 1 · Graphics and recovery

**Scope**  Development on `through-wild-eyes-beta-polish`. [Phase 0](BETA_POLISH_BASELINE.md) recorded the reviewed build at `213ec76`. The implementation also includes the shared input and worker changes from [main at 413e4ce](https://github.com/jktaruc/offline-games/tree/413e4ce62515f26fea459b558db3560b4b00bfdd/through-wild-eyes). No changes to production, geography, models, gameplay objectives or save format. No new runtime dependencies.

## What changed for players

|Before|Now|Evidence|
|---|---|---|
|A missing menu script could leave an inert game before the progress bar appeared.|The page shows a recovery screen independent of game scripts, fonts and CSS. The menu has a 12 s deadline, Retry and the existing map link.|[Missing game.js](phase-1/chromium-bootstrap.jpg)|
|The same “Flight unavailable” error covered no context and missing WebGL 1 features.|An unavailable context explains why Low still needs WebGL. If a context opens but lacks required features, the details identify each gap.|[Before](beta-baseline/no-webgl.jpg) · [After](phase-1/chromium-no-webgl.jpg)|
|Network, corrupt terrain and renderer failures shared generic advice.|The progress bar counts 26 required files. A single 18 s asset deadline covers data and scripts, including the final species registry. Diagnostics identify a failed file, pending requests or a graphics failure.|[Short terrain file](phase-1/chromium-asset.jpg) · [Renderer failure](phase-1/chromium-renderer.jpg)|
|Graphics loss stopped play before the normal checkpoint save. Retry reloaded the menu.|Pause simulation, controls and sound, attempt a checkpoint and report its status. When the browser restores graphics, Resume returns to the same session or open panel. A manual restart reopens the animal at a safe checkpoint.|[Interrupted](phase-1/chromium-interrupted.jpg) · [Two ducklings after Resume](phase-1/chromium-resumed.jpg)|

The original Cloud Chrome incident has no GPU or network trace. Disabling WebGL reproduced its symptom. A blocked context, browser policy, driver problem or resource exhaustion can all prevent context creation. A null context alone cannot identify which one occurred. The test host also ran the game successfully with software WebGL. The new **Technical details** are local and copyable. No telemetry is sent.

## Implementation and limits

- [index.html](../index.html) guards menu startup. [flight.css](../flight.css) keeps recovery actions reachable and limits gesture restrictions to the relevant surfaces with the shared Ronin input runtime.
- [startup.js](../startup.js) uses the actual play canvas. It tries WebGL 2, retries without antialiasing when appropriate, then tries WebGL 1. Low on WebGL 1 requires instancing, 32-bit indices, ten vertex attributes and 1024 px textures. Texture and renderbuffer limits restrict available presets. [habitat.js](../habitat.js) bounds viewport dimensions as well as total pixels. These are hardware capability checks. They cannot predict sustained frame rate or remaining GPU memory.
- The loader checks file status, essential data shapes, fixed grid lengths and script entry points. A deadline rejects even if aborting a script fails. Optional material maps remain asynchronous. These time limits cover downloads after HTML starts executing. A hung browser process or blocked main thread cannot display a timer.
- [motion.js](../motion.js) releases controls on interruption and skips drawing when graphics have already failed. The first or restored frame checks for reported out-of-memory and shader-link errors. [game.js](../game.js) defers initial placement saves until that draw succeeds. A partially constructed world requires a restart.
- The existing `through-wild-eyes.v2` key, achievements, modes and safe-contact checkpoints are retained. A page checks for unreadable records, unknown versions and a changed stored value before ordinary saves. A conflicting save during recovery warns the player and offers an export of the current run. This comparison cannot make simultaneous writes atomic or change old tabs already running previous code. Import validation and preview isolation remain Phase 8 work.
- A manual Retry or Restart on Low records a one-use request in session storage scoped to the game path. Without session storage a reload returns to the selector. A full reload recovers saved progress only. The active duckling escort and exact pose survive an in-place resume only. The map link opens the existing V2 experience and depends on its availability.
- [sw.js](../sw.js) adds the startup script to 34 core requests, retains 12 optional maps, and bumps the game cache from `through-wild-eyes-12-input2` to `through-wild-eyes-13-input2`. Cleanup targets numbered game caches. The worker still activates immediately. Before any shared-origin preview, isolate its cache, saves and assets, and test controlled activation and upgrades from old pages.

## Verification

### Reproduce the new checks

Run from `through-wild-eyes/` with Node and Python Playwright installed. Leave the first command running in another terminal. Set `CHROMIUM` and `WEBKIT` to custom executable paths if required. Set `TWE_SHOTS` to an empty output directory for the review images.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory ..
node --test --test-isolation=none tests/*.test.js
python3 tests/startup.py chromium
python3 tests/startup.py webkit
python3 tests/offline_recovery.py chromium
python3 tests/offline_recovery.py webkit
```

|Check|Result|
|---|---|
|[Node regressions](../tests/startup.test.js)|41 passed, 0 failed, 0 skipped. All 37 original tests plus four covering capability ceilings, antialias retry, missing WebGL 1 features and simulated loss, shader failure and memory exhaustion.|
|[Startup and recovery](../tests/startup.py)|Chromium 156 and WebKit 26.5 passed menu resource failures, no context, missing extensions, short terrain, empty controller, injected renderer error, Retry, Low, future and unparseable saves. Chromium also waited out both real deadlines with stalled requests.|
|Live context loss|Both engines exposed `WEBGL_lose_context`. After a dabble and swim, both saved the meal and swim distance, restored graphics and resumed with the duckling escort intact. Further synthetic events tested a paused panel, Low reload and a conflicting family badge saved by another tab. Both preserved the newer journal. Chromium downloaded the emergency export and parsed it with the game validator.|
|Tablet paths|Chromium forced to WebGL 1 and WebKit using WebGL 2 both ran Low at 419 × 559 in portrait and rotated to landscape. Both passed launch, grip, map, species change and the first Adventure objective.|
|Shared input|The repository coverage and sync checks passed for 54 playable entries. The unmodified mobile-touch suite passed with the CI-pinned Playwright 1.61.1 package. Rapid taps, simultaneous touches, rotation, menu interaction and the cross-origin iframe use the shared fixture. All 54 entries opened in both orientations. The nine standard offline samples include the separate V3 title.|

|[Offline recovery](../tests/offline_recovery.py)|Both browsers installed the worker on an isolated loopback origin served with HTTP `no-store`. After one meal the test shut down the server, reopened offline, rotated, flew, landed, paused and resumed. A synthetic interruption followed by Restart on Low retained the meal and flight. Both recorded non-black pixels in a live 559 × 419 frame.|
|Real-loop and controlled gameplay|Both original play scripts passed including both cameras, left-handed controls and park save isolation. Chromium also entered all five modes offline with the two flying species. The river tests passed in both engines and Chromium tablet mode. Model, flight view and mechanics checks passed including 24 perches, 24 grips and four roof approaches.|

**Recovery evidence**  The two landscape frames use the same recovery steps. Their headings and simulation clocks differ. The WebKit capture shows dark speckling around the bill and wing edge. Compare materials on physical Safari in the visual phase.

|[Chromium after offline restart](phase-1/chromium-offline.jpg)|[WebKit after offline restart](phase-1/webkit-offline.jpg)|
|---|---|
|![Low duck beside the bridge in Chromium](phase-1/chromium-offline.jpg)|![Low duck on the river in WebKit](phase-1/webkit-offline.jpg)|

**Failures found during testing**

- A real Chromium context loss could reach Three.js r128 shader diagnostics mid-draw. Checking for a lost context before drawing and on a failed draw fixed this race. A duplicate status ID also hid the checkpoint message. Both corrected paths passed in Chromium and WebKit.
- The first two-tab test used a single-page Playwright context. It now creates an explicit shared browser context. The system Chromium blocked storage in a cross-origin test fixture. The repository-pinned browser passed the complete suite unchanged.
- WebKit returned an internal navigation error in Playwright's offline emulation after activation. The separate server-shutdown test above worked. The first screenshot at HUD arrival was black behind the overlay. The test now waits for multiple rendered frames and checks actual pixels. The offline emulation error itself remains unexplained.

**Progression and animation**  Both engines passed the ecosystem, Living World, primary and alternate Adventure routes, story completion, parent reload, descendant, Survival, rescue and backup checks. Chromium tested the downloaded backup and WebKit used the serialised snapshot. The existing Duck capture completed 216 frames in a temporary directory, leaving the reference movie untouched. These tests use [controlled simulation](../tests/driver.py) in addition to real browser inputs. Only the live-loop checks exercise normal frame scheduling.

## Performance

The seven runtime files add 13,628 bytes on disk relative to `413e4ce`, about 5,026 extra bytes with each file compressed separately using gzip. There is one additional core script. No new geometry, textures, per-frame render passes or pixel budget increases. The motion loop checks for context loss before advancing. Frame diagnostics run only on entry or recovery.

[Cold launch](../tests/cold.py) measured once per animal in Chromium after the other browser checks finished. Medium, 390 × 844 CSS px, DPR 3, 458 × 992 drawing buffer. Simulated 10 Mbit/s down, 2 Mbit/s up, 80 ms latency, no service worker or HTTP cache. Compare the first HUD state in the [Phase 0 samples](BETA_POLISH_BASELINE.md#performance-baseline) with this branch.

|Animal|Phase 0|Phase 1|Draw calls|Triangles|10-interval callbacks/s|Resource body bytes|
|---|---:|---:|---:|---:|---:|---:|
|Cockatoo|4.915 s|3.521 s|34|120,068|5.71|2,479,813|
|Flying Fox|4.156 s|2.985 s|29|96,247|5.56|2,479,813|
|Duck|5.139 s|2.894 s|24|76,609|5.50|2,479,813|

Every flight accepted touch and reached Gliding. Initial draw calls and triangles matched Phase 0. Resource totals at sampling rose 10,520 bytes from 2,469,293 and exclude the navigation document. Optional resources may arrive at different times. The HUD can appear before presentation. A single software-rendered sample per animal on different host loads cannot establish a speedup, a five-second playable startup guarantee or mobile FPS.

## Phase decision

**The Phase 1 automated gate passed.** 41 Node cases and 28 browser configurations passed on their final runs. The latter comprise all 24 [baseline configurations](BETA_POLISH_BASELINE.md#test-ledger), including the temporary Duck recording, plus two startup and two recovery runs. The separate mobile-touch checks also passed, including a targeted warm offline load for this game.

Targets iPad mini 4. Physical-device testing pending. On iPadOS 15.8.7 Safari test Low launch, concurrent touch, rotation, background and return, and reopening after disconnecting Wi-Fi. Repeat on iPhone 13-class hardware at Medium. Measure first responsive input, ten-minute frame times, heat and memory. A real OS process kill can recover only what was already on disk.

**Next recommended phase**  Improve the first session with a recommended Cockatoo flight, short optional species guidance and clear availability for each mode. Keep all three animals and the existing five modes. Duck still has two selectable modes. No shared-origin beta deployment until the save and update gate is complete.

# Repository instructions for offline-games

These instructions apply to Codex and all other contributors and agents working in this repository.

## Publish game updates

Deployment is part of the definition of done for game implementation tasks. Automatically publish completed, tested updates to [GitHub Pages](https://jktaruc.github.io/offline-games/) without waiting for a separate upload request.

GitHub Pages at `https://jktaruc.github.io/offline-games/` is the only default public host for this repository, including playable previews and prototypes. Publish previews at a separate path so they do not replace an existing release. Do not publish a public copy to OpenAI/ChatGPT Sites, itch.io, or another host unless the user explicitly requests that destination for that build. Local or private test runs are fine. If Pages is blocked, report the blocker instead of publishing elsewhere. Keep private or personalised builds unpublished unless the user explicitly approves public release.

1. Run the relevant tests and any required build before publishing. Smoke-test the changed behavior in the affected games. Never deploy unfinished experiments or untested changes. If a test or build fails, fix the failure and rerun the checks before deploying.
2. Commit only the intended changes and push them. Respect branch protections, required checks, reviews, and pull request rules. If a PR is required, open it and merge it once the requirements are met. Otherwise, a fast-forward push to `main` is sufficient.
3. Use the repository’s GitHub Pages workflow triggered by updates to `main`. After Pages switches to the GitHub Actions source, use the **Mobile touch** workflow in `.github/workflows/mobile-touch.yml`; do not bypass its check. Track the run for the resulting commit on `main`. Where possible, confirm it succeeds and check that each live game loads with the expected change.
4. Always include a clickable live link for each updated game in the final response. Use its actual path and the deployed commit hash as a cache-busting query parameter, e.g. `https://jktaruc.github.io/offline-games/<game>/?v=<deployed-sha>`. For the game catalog, use `https://jktaruc.github.io/offline-games/?v=<deployed-sha>`.

Report the tests run and the deployment status. If publishing is blocked or verification is incomplete, explain what remains and label any link accordingly. Never claim an unpublished update is live.

## Mobile touch protection is required for browser games

- Scope `touch-action: none` and protection from selection, touch callouts and native dragging to the gameplay surfaces and hold controls. Use `touch-action: manipulation` for tap-only controls in scrollable areas. Keep browser zoom, scrolling, keyboard/focus, and text editing in menus and settings. Never add a globally locked viewport, a body-wide `touchmove` cancellation, or a global double-click suppression.
- Use [shared/ronin-mobile-input.js](shared/ronin-mobile-input.js), not a new gesture filter. Mark surfaces using `data-ronin-play`, `data-ronin-tap`, or audited selectors in [tools/mobile-touch-targets.json](tools/mobile-touch-targets.json). Exempt native controls with `data-ronin-native`; do not move them under a `touch-action: none` ancestor. Keep any existing in-game pinch, wheel, tilt, dragging, and other gestures.
- Track controls by pointer or touch ID, release them on cancel, lost capture, blur, backgrounding and rotation; do not discard a second finger. A game can clear non-pointer state through `ronin:input-reset`. Do not implement cancellation by dispatching a click or triggering a new attack/action. The optional hold-only adapter applies only to a verified legacy release-only handler.
- Run `python tools/sync-mobile-touch.py` to refresh self-contained game entry points and `--check` to validate them. For a new game, add its actual screen/control selectors and service worker rule. Update the affected worker cache version and any content hashes without changing save keys, removing unrelated caches, or adding an online dependency to the offline build.
- Test rapid taps, two or more simultaneous fingers, intentional camera gestures, interruption/release, portrait/landscape, and menu scrolling/text input. Check warm-start offline and an iframe as well as standalone. Report browser automation, emulation and physical iOS/Android/PWA/itch tests separately. A Pages deployment does not update an existing itch upload.

For new controls, use the shared input runtime's per-contact binder or keep the engine's already-tested input API. Track an independent contact for each hold, release on terminal events and interruptions, and never synthesize a click on cancellation. Use bounded, opt-in action queues for taps that need to survive a render/physics boundary. Sensor/input preferences belong in a per-game settings key, not in campaign saves. Capture only genuine drag/hold targets; do not capture tap-only UI or change controls that already support slide-between-pedal input. Test the game in both orientations, including real editable and scrolling menus; never globally disable keyboard navigation or viewport zoom.

### Required mobile check before release

- Every newly tracked HTML entry point that runs a game must be registered in `tools/mobile-touch-targets.json`. Standalone previews and editions count too. For a non-game page or a source template that feeds a protected build, add an exact-path classification with its purpose to `tools/check-mobile-touch-coverage.py`; never exempt a whole game directory.
- Before opening a release PR, run `python3 tools/check-mobile-touch-coverage.py`, `python3 tools/sync-mobile-touch.py --check`, and `node tests/mobile-touch.cjs` with Playwright Chromium and the repository served over localhost (see the test header). The **Mobile touch gate** job must pass. CI is browser automation, not physical-device testing.
- Use `main` pull requests once GitHub requires the **Mobile touch gate**. Keep GitHub Pages on the **GitHub Actions** source once migrated, so only builds that pass the gate can publish. The Pages workflow does not publish previews from feature branches, alter saves, or upload to itch.io.

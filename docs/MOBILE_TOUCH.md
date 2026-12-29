# Ronin Lab mobile touch protection

The canonical module is [shared/ronin-mobile-input.js](../shared/ronin-mobile-input.js). [The entry-point registry](../tools/mobile-touch-targets.json) covers 41 playable pages, including catalog games, playable demos, archived preview versions, and the nested Detective Pip and Guildbound builds. The catalog and iPad portal, non-playable balance pages, Pagawa, and the Bellflower package installer are not play areas. Bellflower's separately supplied game package is not in this repository.

The generator inlines the module so standalone HTML, cached pages, and itch-style iframes do not need an internet connection to load it. Use the generated HTML in any future itch package. No existing itch upload or historical download ZIP was replaced.

## Integration

1. Opt in with `data-ronin-play` for a gesture surface or continuously held control, and `data-ronin-tap` for tap-only controls that must still scroll. Keep editable/scrollable menus outside protected ancestors; use `data-ronin-native` to additionally exempt a custom input from the event fallback.
2. For an existing build, add narrow selectors to the registry and run `python tools/sync-mobile-touch.py`. For a new game add a worker rule if needed. Commit source *and* generated entry points; `--check` verifies synchronization.
3. Keep each game's own pointer/touch handlers. Handle `pointercancel`, `touchcancel` and lost capture. Listen to `ronin:input-reset` on the document if the engine has extra state to clear after blur, backgrounding or rotation. No synthesized click or attack is emitted on cancellation.
4. Ship exact verified assets together with their existing scoped service workers. Cache versions and pinning hashes advance; save keys do not change.

## Browser checks

Serve the repo root over HTTP on localhost, install a Playwright Chromium runtime, then run `node tests/mobile-touch.cjs`. The suite covers startup of each configured page, rapid touch taps, independent fingers, app pinch event delivery, foreground interruption, editable/scrollable menus, simulated portrait/landscape and cross-origin embedding, and warm offline reloads for a representative set. Physical iOS Safari, Android Chrome, installed-PWA behaviour and a published itch.io embed require separate device testing.

## Universal Input v2

- All registered pages use the same RoninMobileInput runtime. Suppression of pull-to-refresh/overscroll is limited to an active gameplay contact, and only works where the browser permits it. No OS back/home gesture is intercepted. Gameplay buttons provide an immediate held-state highlight without a transition.
- Existing engines keep their input loops. The runtime offers a per-pointer binder, a bounded action buffer, joystick response, validated per-game preferences, and lifecycle adapters for vanilla, Three.js, Phaser (optional scene shutdown), and Godot canvas exports. Those adapters do not patch engine internals.
- University Belt keeps the existing steering sensitivity/wheel/camera options and adds persistent steering side, control size, camera shake and optional parking-brake vibration/fullscreen. Skyfold (main build) keeps its existing dynamic stick and adds an optional fixed stick, touch movement and look sensitivity, button sizes and optional haptics. It clears stale movement/look and multi-contact action state on interruption. Existing desktop controls and save data stay separate.
- Other games retain their mechanics, camera bindings, and menu layouts. Their shared browser-level coverage is not a replacement for a game-specific HUD redesign or physical Safari/Android testing.

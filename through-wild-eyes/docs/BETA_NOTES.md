# Through Wild Eyes · Preview notes

**One park. Many lives. See the world differently.** Follow a flock to breakfast, take off from a roost at dusk, or lead two ducklings across the river. A guided first outing, a family story and a quiet free flight all share the same landscape. Progress stays on your device.

[Play the preview](https://jktaruc.github.io/offline-games/through-wild-eyes-beta/) · [37-second gameplay reel](beta-scenes/through-wild-eyes.mp4) · [Screenshots and testing](BETA_QA.md) · [Controls](CONTROLS.md) · [Backups and updates](BETA_SAVES.md)

## What's changed

* **Three animals, five modes.** Duck joins Life Story, Survival and Adventures. Learn to paddle, forage and fly before bringing up a pair of ducklings. Complete the story to follow a descendant. Try four short river routes.
* **A first outing for every animal.** Living World offers skippable lessons. Switch between simple and full displays. The settings include a left-handed layout, reduced camera motion and a Low startup option.
* **A changing park.** Look for foragers moving to sheltered trees, fresh nectar at dusk, a quiet crossing after visitors leave and different weather on later days. Survival tracks each of four difficulties separately. Free Roam stays free of survival pressure.
* **A closer view.** Softer takeoffs and landings, river-edge plants, changing light on the water and better visibility for night flight. The original adult cockatoo and flying fox remain.
* **Local saves and offline play.** The preview has its own journal. Bring a copy of your progress with Export and Import. Check Settings before disconnecting. Save and update returns a journey to a safe checkpoint.

## Limits to keep in mind

The area is a bounded section of the real landscape. Ecology, family behaviour, time scales, food and sounds are interpretations. Family members regroup after reloading. Visitors use a few paths. Close foliage can look flat. Night contrast varies by display. The menu art shows the two fliers. There is one sound toggle. The game has no background music.

A compatible WebGL context is required. The fallback map opens a separate app. Offline play and local saves depend on browser storage permissions and available space. Export before clearing site data. The beta does not sync progress back into production. A backup replaces the entire preview journal after confirmation.

Targets iPad mini 4; physical-device testing pending. No sustained mobile frame rate, thermal stability or human enjoyment claim is made. Please include device, browser, mode, animal and steps to reproduce in feedback. Keep personal save files private.

## Recommendation for a later itch.io release

Keep the Pages preview for evaluation. Require owner sign-off, human control and comfort checks and the [hardware run](BETA_QA.md#device-release-checks) before public release. For an approved itch.io build, stage a private HTML5 draft first. Bundle the required sibling park assets and font locally in a self-contained archive with a root entry page. Rebase links, preserve a separate save namespace and regenerate file hashes for that layout. Review attribution and redistribution rights, especially for the park data, generated art and character references. Credit the map sources in the listing as well as the game.

Test mobile fullscreen resizing, focus, multiple fingers, blocked third-party storage, export/import and the absence of a service worker in the actual embed. Offer the standalone version for offline play if the host restricts workers. Use the gameplay reel and real phone and desktop screenshots, label the work a beta and state the device limits. No itch.io upload is part of this preview.

# The Missing Slipper · scent preview

This branch changes the walk from Ate Mila to the two witnesses. The original case, ending, map, sprites, sounds, journal and affection rewards remain in place.

## At the fork

Wait beside the slipper. Bantay checks the smoky breeze and the familiar flowers in turn. Sniff (R) asks him to check again. Choose by walking. A few steps are enough to pick up a trail, and doubling back before the first clue lets you change your mind.

* Smoke curls up toward the barbecue cart. Alternating paw prints mark the familiar scent.
* Bantay trots ahead and lowers his nose when you stop on a stronger signal. When it fades he slows, looks back at you and turns to the trail again. The status text describes what he smells.
* Guide me is available with mystery hints enabled. Only pressing it starts the existing walk to a lead. You can steer again at any point.
* Talk to the neighbour when Bantay finds the source. After either clue he looks for the other scent. Call, Pet and Play take priority and tracking resumes afterward.

The four-corners button beside the journal requests fullscreen. If the browser denies that request, the game explains how to try a home screen launch. Browser and OS support determine whether the bars can hide.

## Build and isolation

Start from the repository root on `dev/bantay-scent`. The reference static build is unchanged from `00911ca82cd8ea33a721fa2a31cec0c100360dc7`.

```sh
cd bantay-and-me
npm ci
npm run build
npm test
python ../tools/sync-mobile-touch.py --check --only bantay-and-me-scent
npm run e2e -- --workers=2
```

The build writes only the preview to `../bantay-and-me-scent/`. Its manifest and worker resolve relative to that directory. Its cache prefix is `ronin-scent-preview-`, outside the release worker's cleanup prefix. The update button still saves before activating a waiting worker. Saves use `ronin.scent-preview.adventure` and its `.backup` key. Settings use `ronin.scent-preview.settings`. Version 2 and the version 1 migration are unchanged. The preview starts a separate adventure and never imports the release slot.

## Evidence

[Reference fork](evidence/scent/before.png) · [Playable fork](evidence/scent/after.png) · [Trail clip](evidence/scent/trail.mp4) · [Stronger](evidence/scent/stronger.png) · [Fading](evidence/scent/fading.png) · [At the cart](evidence/scent/cart.png) · [Larger text](evidence/scent/large.png) · [Landscape](evidence/scent/landscape.png)

Run `node tests/capture.mjs --before` and then `node tests/capture.mjs` after the suite to repeat the two 390×844 approaches from fresh contexts. Install FFmpeg with libx264 support for the second command. The clip records Chromium frames at their observed times. The inspection flag exposes scene observations to the test runner. Movement and choices use game controls.

## Human and hardware checks

Pending. Give a first-time player the fork without instructions. Ask “Which way would you go, and what did Bantay do that made you choose?” Check whether they can name a visible response before expanding the case. Physical iOS Safari, Android Chrome and installed PWA tests are also pending, especially fullscreen, browser bars and safe areas. No itch.io upload.

## Preview checks

[Pages build 07378c6](https://jktaruc.github.io/offline-games/bantay-and-me-scent/?v=07378c6cad951be29bc463e79a4e00ea23079e41) · [Release reference](https://jktaruc.github.io/offline-games/bantay-and-me/?v=00911ca82cd8ea33a721fa2a31cec0c100360dc7)

Local production build and shared touch registry validation passed. All 11 Vitest checks and 17 Chromium scenarios passed, with 15 in the main run and two additional mobile cases. No failed checks in those runs.

| Check | Observed result |
| --- | --- |
| Fresh saves, both clue orders | Both completed on foot with a mistaken deduction, retry, joint discovery, return, High five and free-roam reload. The journal retained the case. |
| Change of direction | The smoke strengthened toward the cart. Retracing steps gave Fading and a glance back. Turning again restored Getting stronger. |
| Optional assist | Changing hints hid and restored Guide me. An explicit tap walked to Jun. Call, Pet and Play each gave way to tracking again. |
| Chromium mobile emulation | 390×844 and 844×390, larger text, joystick plus a second finger on Sniff, rotation and interruption passed. Gameplay zoom protection and native menu controls passed. |
| Fullscreen | Chromium entered and exited. An iframe denying fullscreen showed home screen advice and returned to the game. The volume slider accepted keyboard changes. |
| Offline restart | A waiting worker required consent, saved and reloaded once. The fork reopened offline, preserved text size and produced a stronger cue on walking. Both games reopened offline on one origin with distinct saves and settings. |

The short desktop headless Chromium sample measured about 52 animation callbacks per second across 120 frames with two workers. This is a scheduling measurement in the test environment. It does not establish mobile frame rates.

The 10.8-second portrait capture shows Bantay lowering his nose, then turning toward the player on a fading trail. The two-line location name with large text still leaves the header controls visible. Characters can briefly overlap near Mila. The first-time player check remains necessary to judge whether the poses alone communicate the choice.

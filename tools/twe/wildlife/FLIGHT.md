# Through Wild Eyes · Wingbeats and glide control

[Combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=6f80be4576ad9232507ba5ba91985b1f80ca929d) · [Previous rig review](DUO.md) · [Species photographs and footage](FIELD-REVIEW.md)

To feel the change, take off and hold the flap control until clear of the trees. Release it and pull up. At normal glide speed the animal descends gently. Dive for two seconds from sufficient height, then pull up again. The animal can now climb briefly while it slows. Resume flapping to keep climbing. For a turn, watch the inside wrist and then release the stick to see the wings level.

The grey-headed flying fox and sulphur-crested cockatoo remain the only selectable animals in this preview. The other five species are still present as wildlife. The development build retains the full roster for regression testing.

| Version | Revision | Build |
| --- | --- | --- |
| Previous source | `d19648ba8dad6c1ea3a894ae876c28b6283eb364` | `43b9870572` |
| Flight source | `feature/wildlife-flight` | `70acc540dd` |
| Previous preview | `25dabe119dffb9d8243bdaebc68ca3fa3d0d0ea7` | `1077db931b` |
| Flight preview | `6f80be4576ad9232507ba5ba91985b1f80ca929d` | `64452bd48a` |

## What to inspect

**Grey-headed flying fox · Pteropus poliocephalus.** The bat drops from its inverted grip. Thrust builds over a longer interval than the cockatoo's. The inside hand sweeps back in a turn while the outer wing exposes more membrane. The loaded web curves during the downstroke, flattens and sweeps back in fast flight, then opens during recovery. Grip, finger paths, the painted membrane and the 18-value replay format come from the earlier rig.

**Sulphur-crested cockatoo · Cacatua galerita.** The bird pushes up from its perch. The wrists move at slightly different times when entering and leaving a bank. At speed the hands sweep back and the tail narrows. It fans into the flare. Feet reach forward before contact and stay down as the approach flag clears. Earlier, the grip could retract again immediately after landing.

The field review identifies photographs of a grey-headed flying fox opening from a roost and in flight, and close views of a sulphur-crested cockatoo's flight feathers. For movement, three related-species studies informed the design.

* [Iriarte-Díaz et al., 2012](https://doi.org/10.1371/journal.pone.0036665) describe changes in stroke frequency or area and camber under load in the lesser dog-faced fruit bat, *Cynopterus brachyotis*.
* [Hedrick and Biewener, 2007](https://doi.org/10.1242/jeb.002055) and [Hedrick, Usherwood and Biewener, 2007](https://doi.org/10.1242/jeb.002063) examine banking, heading change, wing asymmetry and roll damping in the galah, *Eolophus roseicapillus*.

These are qualitative analogues. The existing nominal cadence of 2.8 Hz for the bat and 3 Hz for the bird, stroke shape, camber response and force coefficients are gameplay parameters. The tests measure the simulation. There is no claim of species-specific aerodynamic calibration.

## Why flight changed

The previous glide controller calculated available climb from speed above the stall threshold. It also pulled speed back toward the faster normal glide speed. Together these produced a continuous climb in still air without wingbeats.

Now the pilot can pull up using speed above the normal glide speed. A dive converts some lost height into forward speed. A pull-up spends it. Banking costs speed and lift, and a fast dive turns in a wider arc. Assisted flight, speed limits, takeoff boosts and assisted landings remain deliberate concessions to playability.

The simulation advances one wingbeat per cycle for each player. Speed, pitch, roll and flare affect the clock. It ramps thrust up and down, averages the oscillating part of lift across each simulation interval and shares the resulting phase with both wing poses and the audible stroke trigger. Switching cameras leaves that clock running. Lab models and visible companions have their own clocks. AI routing and other species' flight controls retain their previous behaviour.

### Controller measurements

Both builds used the same input sequence at 60 steps per second, with assistance and no wind or obstacles. Height starts at 70 m. The glide test starts at each species' normal glide speed. The second sequence begins at cruise, flies under power for two seconds, dives unpowered for two seconds and then pulls up.

| Simulation | Grey-headed flying fox | Sulphur-crested cockatoo |
| --- | ---: | ---: |
| Height change after 10 s holding up without flapping, previous | +9.05 m | +32.28 m |
| Same input, revised | −7.47 m | −11.99 m |
| Revised speed at end of dive | 11.48 m/s | 17.01 m/s |
| Revised speed after 1 s pulling up | 10.26 m/s | 13.06 m/s |
| Revised vertical speed at that point | +1.68 m/s | +2.03 m/s |
| Distance between 30 and 60 Hz endpoints in a separate 3 s climbing turn | 0.174 m | 0.400 m |

The automated flight test also starts a dive directly from cruise without the two-second lead-in. Its end speeds differ slightly. It checks repeated pitch changes, mirrored turns, wind drift, stall cues, phase continuity, launch direction, branch contact and foot position after touchdown. Tests at different simulation rates measure sensitivity to time steps. They do not measure rendered frame rate.

## Combined park measurements

Chromium and SwiftShader used a low preset with the wildlife and vegetation systems active. The mobile viewport measured 1024 × 768 CSS pixels and the drawing buffer measured 655 × 491 pixels. Each pair used the same camera, field of view, time of day and seed. The benchmark took off and held the animal in place 28 m above its starting location to keep the same park geometry on screen. Powered wing strokes and controller updates continued. Each sample used 20 simulation steps to settle the pose, three warmup frames, then twelve measured frames with synchronised pixel readback.

All entries run from previous to revised. The second run reversed the startup order. GL time is the mean WebGL timer result across the measured interval. Heap is the peak sampled JavaScript heap, excluding native and graphics allocations.

| Animal and startup order | Median ms | GL ms | Heap MiB | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flying fox, previous first | 255.0 → 262.2 | 277.0 → 258.8 | 68.8 → 68.6 | 29 → 29 | 182,220 → 182,220 |
| Cockatoo, previous first | 386.9 → 366.4 | 388.9 → 370.2 | 70.2 → 70.2 | 105 → 105 | 305,566 → 305,566 |
| Flying fox, revised first | 249.9 → 258.7 | 255.9 → 268.9 | 68.5 → 68.7 | 29 → 29 | 182,220 → 182,220 |
| Cockatoo, revised first | 374.8 → 353.1 | 380.1 → 349.4 | 70.1 → 70.1 | 105 → 105 | 305,566 → 305,566 |

Time from navigation to game start was 12.32 → 11.22 s and 4.50 → 11.05 s in the two trials. The software GPU process used 3.8–3.9 CPU cores. The synchronised readbacks, software rasterisation and small sample make this a relative regression check. Physical GPU load, sustained 30 or 60 FPS and thermal headroom remain unverified.

An isolated CPU test in Node v24.22.3 exercised the actual flight controller, painted player pose and world matrices, excluding the park and renderer. Median time per update was 901.0 → 919.7 µs for the bat and 9.6 → 10.1 µs for the bird. Each test alternated the order of the builds across 15 measured runs of 180 updates after five warmups.

In these two trials the median frame time increased roughly 3% for the flying fox and decreased roughly 5–6% for the cockatoo. Neither rig added draws or triangles. The peak sampled JavaScript heap changed by at most 0.2 MiB in the paired views. Startup varied substantially, especially for the earlier build. Recheck the bat and startup timings on devices before making performance claims.

## Reproduction and integration

Run from the source checkout. For the paired benchmark, serve the two listed Pages revisions at the corresponding loopback origins, then swap the two origins and choose a fresh output folder. Playwright needs Chromium with WebGL.

```sh
node tests/through-wild-eyes-definitive/wildlife-flight.mjs
python3 -B tools/twe/wildlife/pack.py /tmp/Wildlife-Lab.html --baseline d19648ba8dad6c1ea3a894ae876c28b6283eb364
node tests/through-wild-eyes-definitive/wildlife-paired-perf.cjs http://127.0.0.1:8930 http://127.0.0.1:8933 /tmp/flight-pair --flight
```

The exported Lab can compare ascent, dive, powered flight, bank, glide and braking. The Lab uses representative speeds for pose inspection. The 24-second review video instead drives both model revisions with their own controllers at 48 simulation steps per second. Each shot uses matching inputs and a body-following camera with translation and yaw removed. Launch and bank play at half speed. Dive and glide play at normal speed. The comparison chart uses separate continuous controller runs.

The five runtime edits sit under `through-wild-eyes-definitive/js/`. Retain the optional player clock in `movement.js`, the new `ronin-wildlife/flight.js` module, its state in `ronin-wildlife/fox-motion.js` and the pose inputs in `models/painted-flying-fox.js` and `models/painted-cockatoo.js`. Concurrent movement and pose edits need manual reconciliation. There are no changes to the vegetation module, save schema, controls, worker logic or shared assets. Existing atlas and Three.js licensing still apply. No third-party photos, video, music or new dependencies ship in the preview.

Regenerate import stamps and the manifest with `python3 -B tools/twe/definitive.py`. Stage the preview with `python3 -B tools/twe/visual-overhaul.py PATH_TO_CLEAN_SITE` in a separate checkout without the preview folder. The optional `--all-species` flag is for local regression checks only. Copy just the default `through-wild-eyes-visual-overhaul/` folder into the Pages checkout. Confirm worker and save isolation before publication. The 49-file preview change includes generated stamps and the manifest. After normalising build IDs the five edited scripts match the source build, with a net increase of 7,267 bytes of uncompressed JavaScript.

## Validation and remaining checks

* Flight, saves, contact, joints, field behaviour, rig, grip, realism and polish checks passed. The gameplay matrix included all seven development animals, journey and career progress. The two-animal preview passed saved-selection fallback, unavailable links, mode and daily-score checks, photos and background wildlife visibility.
* Playwright exercised calls, movement in both directions on a branch, takeoff, approach, landing, a camera change, powered banking and gliding for each playable animal. The scripted return can request the original site directly when no approach is selected. The local all-species integration build also passed the combined contact, wind, rendering and offline tests. This build stays local.
* The Lab and 24 paired animation sequences passed transform and rendering checks. The exported Lab ran offline with local image and video input. The comparison page passed offline decoding of eight studio pairs and two matched park views, keyboard operation and narrow layouts. An initial gallery check exposed a hidden studio frame displaying under the park view. The corrected gallery passed at 320, 390 and 1050 CSS pixels.
* Chromium mobile touch, input and coverage checks passed. Linux WebKit 26.5 emulation exercised a low-quality launch, rotation, pointer release, scrolling menus and offline reopening in tablet layouts. The worker updated from the previous preview across two tabs while preserving the journal and other caches. The source, preview and private test namespaces remained separate.

The bat membrane and layered feathers still use driven deformation. Extreme angles can reveal overlapping feathers. The flight model approximates airspeed and energy and keeps the existing wind drift and assisted path to a branch. It does not solve airflow, turbulence around individual trees or a free-body landing. Test sustained turns, landing comfort, wing clearance, warm and cold starts, memory pressure and battery/thermal behaviour on physical iOS and Android devices. Test installed and offline operation separately. No itch.io upload changed.

Targets iPad mini 4; physical-device testing pending.

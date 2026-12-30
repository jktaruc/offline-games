# Through Wild Eyes · Wildlife field review

All seven playable species have now been compared with real photographs and moving footage. The field comparison is complete for these subjects. Visual acceptance remains open. The largest measured defect was the ibis bill stopping several centimetres above its feeding surface.

| Revision | Identifier |
| --- | --- |
| [Published visual overhaul](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=adb1e7397148681fa1af1fc3bd7bb3fb28ce8c92) | `adb1e7397148681fa1af1fc3bd7bb3fb28ce8c92` · build `2b2dc7beaf` |
| Published model source | `2f4e8b26ed211446780fbce49a24a0b227e668c9` |
| Private model source | `3272c8df6ef91bf3a416a7dc304d41f653b177d3` on `feature/wildlife-field-review` |
| Private builds | Definitive `efdc41ad6f` · staged preview `c0055f4023` |

This report records the original field comparison. Its private build was subsequently published to the combined preview in `728203c`. The [anatomy and animation review](ANATOMY-POLISH.md) uses that release as its baseline.

## Evidence and limits

The review uses 17 photographs, six Creative Commons videos and eight public watermarked stock video previews. At least two photographs and one video cover each species. I compared sampled frames at different times with the corresponding poses, including views of the original and revised models. The time ranges refer to the source cuts and are approximate. The stills and the videos often show different individuals. A profile, a rear view and a feeding sequence can answer different questions.

The comparison concentrates on visible landmarks and the order of movements. It does not establish exact animal dimensions, gait rates, wingbeat frequency, age, sex or joint angles. All millimetre values below refer to rig coordinates. The lab model clips deliberately condense the actions. No frame synchronisation to the animals is implied.

The development-only review contains 30 pairs of 864 × 576 PNGs. Both sides of a pair use the same species, action, seed, heading, elevation, lighting and fixed time. The original camera distance and focus were carried over to the new model. The clips show 60 frames per species at 15 fps, using four 1/60 s simulation steps per frame. A control can slow playback to 0.5× or 0.25×. The left side uses the source of the published preview. The exported Wildlife Lab has the same source on the left. Use its Baseline + Wildlife option. The development server retains the original project baseline `73e82d7` by default.

## 1. Grey-headed flying fox

*Pteropus poliocephalus*

The grey head and rust collar stand apart from the dark folded wings. The wrapped edges fall at different heights. In flight, the scallops follow long fingers. The game captures the colour boundary and finger fan. At rest its two sides looked unusually even.

The head leads a one-sided opening. The membrane follows the forearm, then wraps back around the ribs. Peak vertex travel increased from 41.9 to 96.2 mm. The ankle and toe vertices stayed within 0.001 mm of their settled positions on the test branch.

**Review the model clip** &nbsp; Hang → groom → hang. Watch the outer edge on the right of each image and the fixed toe grip.

**Open checks** &nbsp; The colony is a reference for posture and spacing. Neither the distant flight video nor this cylinder test establishes grip on irregular bark, individual wingbeat frequency or fruit handling.

### Photographs

* Inverted colony · [Hanging flying foxes.JPG](https://commons.wikimedia.org/wiki/File:Hanging_flying_foxes.JPG) · Daniel Vianna Mr.Rocks · 26 May 2007 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
* Membrane in flight · [Grey headed flying fox - AndrewMercer IMG41833.jpg](https://commons.wikimedia.org/wiki/File:Grey_headed_flying_fox_-_AndrewMercer_IMG41833.jpg) · Andrew Mercer (www.baldwhiteguy.co.nz) · 10 September 2019 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Opening from a roost · [Grey headed flying fox - taking off - AndrewMercer IMG41558.jpg](https://commons.wikimedia.org/wiki/File:Grey_headed_flying_fox_-_taking_off_-_AndrewMercer_IMG41558.jpg) · Andrew Mercer (www.baldwhiteguy.co.nz) · 25 August 2019 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Head and mantle · [Grey headed flying fox with pup - AndrewMercer - DSC10055.jpg](https://commons.wikimedia.org/wiki/File:Grey_headed_flying_fox_with_pup_-_AndrewMercer_-_DSC10055.jpg) · Andrew Mercer (www.baldwhiteguy.co.nz) · 6 January 2021 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

### Video observations

* **1.2–8.7 s** &nbsp; The head turns first. One wrist lifts clear of the body around 6.2 s while the feet remain anchored. [Getty Images 1437613969](https://www.gettyimages.com/detail/video/grey-headed-flying-fox-stock-footage/1437613969) · preview only
* **2–16 s** &nbsp; Silhouettes cross at different heights and phases. The group timing is useful here, but fingers are too small to resolve. [Grey-headed flying foxes (Pteropus poliocephalus).webm](https://commons.wikimedia.org/wiki/File:Grey-headed_flying_foxes_(Pteropus_poliocephalus).webm) · Tim Gillin · 20 April 2009 · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

## 2. Sulphur-crested cockatoo

*Cacatua galerita*

The folded primaries taper into a long pale tail. The curved yellow crest sits above the forehead and the hooked upper bill overhangs the lower jaw. The model retains these features. Its call previously raised the whole fan immediately.

The fan now rises quickly and settles more slowly after the call. When feeding, the breast pitches forward and the head drops with it. The feet remain under the existing grip controls.

**Review the model clip** &nbsp; Perch → call → release → feed. Compare the crest as the call ends at 2 s.

**Open checks** &nbsp; The lab Feed pose uses a perch, while the garden clip shows a ground approach. The game still switches between folded and extended feather groups. The yellow wash under the tail is more apparent in the flight photograph.

### Photographs

* Perch and crest · [Sulphur-crested cockatoo (Cacatua galerita galerita) Sydney.jpg](https://commons.wikimedia.org/wiki/File:Sulphur-crested_cockatoo_(Cacatua_galerita_galerita)_Sydney.jpg) · Charles J Sharp (Sharp Photography, sharpphotography.co.uk) · 13 November 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Flight feathers · [Sulphur-crested cockatoo (Cacatua galerita galerita) in flight Mount Pleasant.jpg](https://commons.wikimedia.org/wiki/File:Sulphur-crested_cockatoo_(Cacatua_galerita_galerita)_in_flight_Mount_Pleasant.jpg) · Charles J Sharp (Sharp Photography, sharpphotography.co.uk) · 26 November 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

### Video observations

* **0.5–7 s** &nbsp; The bird turns across the grass, shifts its weight forward and lowers its head. The long tail trails the turn. [Sulphur-crested Cockatoo -Royal Botanic Gardens, Sydney, Australia-8.ogv](https://commons.wikimedia.org/wiki/File:Sulphur-crested_Cockatoo_-Royal_Botanic_Gardens,_Sydney,_Australia-8.ogv) · Flickr.Whisker · 7 May 2009 · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
* **1.6–11.3 s** &nbsp; The yellow vanes spread into a fan, hold and then lower. The head moves during the display. [Getty Images 2193206633](https://www.gettyimages.com/detail/video/sulphur-crested-cockatoo-displays-crest-stock-footage/2193206633) · preview only
* **3.3–6 s** &nbsp; The bird leaves the branch before the full wing sweep. Slow motion supports the order of movement only. [Getty Images 627606424](https://www.gettyimages.com/detail/video/australia-sulphur-crested-cockatoo-in-tree-flies-slow-stock-footage/627606424) · preview only

## 3. Pacific black duck

*Anas superciliosa*

A pale eyebrow borders the dark eye stripe. Light margins separate rows of brown flank feathers above a low waterline. The game has the dark crown, blue-grey bill and green speculum. The previous flank edges disappeared against the body.

Lighter, wider feather margins are painted into the existing shared atlas. During preening the head turns farther back and the bill makes small repeated movements towards the shoulder.

**Review the model clip** &nbsp; Swim → groom → swim. Look at the shoulder and the pale edges of the flank feathers.

**Open checks** &nbsp; The studio shows the full body without a water surface. The reference hides the feet. These views cannot establish immersion depth, underwater foot timing or wake strength. The face bands remain cleaner than the mottled field markings.

### Photographs

* Swimming profile · [Pacific black duck (Anas superciliosa) male swimming Sydney.jpg](https://commons.wikimedia.org/wiki/File:Pacific_black_duck_(Anas_superciliosa)_male_swimming_Sydney.jpg) · Charles J Sharp (Sharp Photography, sharpphotography.co.uk) · 11 November 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Standing profile · [Pacific black duck (Anas superciliosa) male Atherton.jpg](https://commons.wikimedia.org/wiki/File:Pacific_black_duck_(Anas_superciliosa)_male_Atherton.jpg) · Charles J Sharp (Sharp Photography, sharpphotography.co.uk) · 7 November 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

### Video observations

* **0–9 and 13–19 s** &nbsp; The adult glides with a low breast and a continuous wake. Ducklings change direction independently. There is a cut between these views. [Getty Images 498849750](https://www.gettyimages.com/detail/video/pacific-black-duck-anas-supercilosa-swimming-with-her-stock-footage/498849750) · preview only
* **3–7 s** &nbsp; The standing bird turns its bill into the breast and lifts it again while its feet stay planted. [Getty Images 1479247835](https://www.gettyimages.com/detail/video/black-pacific-duck-stock-footage/1479247835) · preview only

## 4. Australian white ibis

*Threskiornis molucca*

The bare dark neck curves above the white breast. During a stride the neck projects forward and the bill curves down from its base. The model retained that outline, but the bill centre stopped 69–86 mm above a level surface during sustained feeding.

A two-step joint solve rotates the neck base during the final reach. The centre of the terminal bill section now cycles 3.1–11.1 mm above a level surface, with no change to leg length or gameplay collision. A small lift separates successive probes.

**Review the model clip** &nbsp; Stand → probe → stand. Compare the tip with the toes in both panels.

**Open checks** &nbsp; The video shows a water edge. The regression uses a dry plane and small slopes. Wading and distant animals can lack a terrain sample. The simulated tip target does not establish sediment penetration or prey capture.

### Photographs

* Upright profile · [Australian White Ibis, Threskiornis molucca.jpg](https://commons.wikimedia.org/wiki/File:Australian_White_Ibis,_Threskiornis_molucca.jpg) · Stu's Images · 20 February 2025 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Walking profile · [Australian ibis (Threskiornis molucca) Sydney.jpg](https://commons.wikimedia.org/wiki/File:Australian_ibis_(Threskiornis_molucca)_Sydney.jpg) · Charles J Sharp (Sharp Photography, sharpphotography.co.uk) · 10 November 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

### Video observations

* **5.8–13.6 s** &nbsp; The neck extends, the curved tip reaches the water around 9.7 s and the head lifts again. [Getty Images 2194331594](https://www.gettyimages.com/detail/video/australian-white-ibis-stock-footage/2194331594) · preview only
* **6.8–17.5 s** &nbsp; On the log a bird dips its head, then opens both wings broadly around 14.5 s and folds again. The lab groom covers the neck turn, with less wing extension. [Australian White Ibis preening.webm](https://commons.wikimedia.org/wiki/File:Australian_White_Ibis_preening.webm) · gails_pictures (https://www.flickr.com/photos/gails_pictures/) · 1 November 2014 · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

## 5. Common brushtail possum

*Trichosurus vulpecula*

Dark markings run from the eyes towards the pink nose, leaving a lighter bridge. The crouched back arches above the shoulders and falls into a full dark brush. The original torso was nearly level and lacked the change of mass over the hips.

The haunches now rise behind the shoulder. The face markings taper towards the nose and the dark brush keeps its width farther down the tail. Existing tail bones and digit controls remain in place.

**Review the model clip** &nbsp; A slow orbit around the branch posture shows the face, rear silhouette and tail. This clip does not demonstrate a trunk grip.

**Open checks** &nbsp; The climbing clip is a New Zealand observation of the same species. It supports reach and weight transfer. The lab has no matching forked trunk. The rounded ear tips and individual hand purchase remain weaker than the references.

### Photographs

* Face and grasp · [Brushtail Possum - AndrewMercer IMG40135.jpg](https://commons.wikimedia.org/wiki/File:Brushtail_Possum_-_AndrewMercer_IMG40135.jpg) · Andrew Mercer (www.baldwhiteguy.co.nz) · 19 January 2019 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Haunches and brush · [Common brushtail possum (Trichosurus vulpecula) Scottsdale 4.jpg](https://commons.wikimedia.org/wiki/File:Common_brushtail_possum_(Trichosurus_vulpecula)_Scottsdale_4.jpg) · Charles J Sharp (Sharp Photography, sharpphotography.co.uk) · 14 November 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

### Video observations

* **4.3–16.3 s** &nbsp; The nose approaches the bark, one hand spreads near 6 s and holds while the head and shoulders advance. A rear grip persists as the body follows. [Getty Images 582783567](https://www.gettyimages.com/detail/video/brushtail-possum-climbs-in-tree-new-zealand-stock-video-footage/582783567) · preview only
* **4–31 s** &nbsp; The dark brush hangs below the beam as the animal pauses. The body moves to the right late in the shot. [Getty Images 1203836395](https://www.gettyimages.com/detail/video/common-brushtail-possum-on-a-beam-stock-footage/1203836395) · preview only

## 6. Eastern water dragon

*Intellagama lesueurii lesueurii*

The strong dark line behind the eye slopes towards the ear. Irregular bars break up the flank. The forelimbs splay and the head stays above the shoulders, even close to the bank. The original basking neck lay almost flat.

The neck now raises the snout in a bask with a smaller compensating rotation at the skull. A broader neck transition, sloped temple marking and broken bars use the same material and geometry budget.

**Review the model clip** &nbsp; Ground → bask → ground. Follow the chin above the shoulders as the belly settles.

**Open checks** &nbsp; Red colour at the breast varies between individuals. The swimming photo identifies the visible head and crest, not the submerged tail wave. Sprint posture and sustained swimming still need a clearer side view.

### Photographs

* Flanks and stance · [Intellagama lesueurii lesueurii , Eastern Water Dragon, Sydney.jpg](https://commons.wikimedia.org/wiki/File:Intellagama_lesueurii_lesueurii_,_Eastern_Water_Dragon,_Sydney.jpg) · Stu's Images · 26 March 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Eye and jaw · [AndrewMercerIMG 5585 Australian Water Dragon.jpg](https://commons.wikimedia.org/wiki/File:AndrewMercerIMG_5585_Australian_Water_Dragon.jpg) · Andrew Mercer (www.baldwhiteguy.co.nz) · 18 March 2012 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
* Swimming profile · [Intellagama Lesueurii - AndrewMercer - DSC00253.jpg](https://commons.wikimedia.org/wiki/File:Intellagama_Lesueurii_-_AndrewMercer_-_DSC00253.jpg) · Andrew Mercer · 29 September 2019 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

### Video observations

* **0–18 s** &nbsp; The chin stays high during the first pause. The animal turns and scrambles at roughly 8–11 s, then pauses with the long tail trailing. [Eastern Water Dragon. video.webm](https://commons.wikimedia.org/wiki/File:Eastern_Water_Dragon._video.webm) · gails_pictures (https://www.flickr.com/photos/gails_pictures/) · 22 October 2014 · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

## 7. Laughing kookaburra

*Dacelo novaeguineae*

A broad head carries a dark upper bill, pale lower bill and uneven brown eye stripe. Dark bands run across a broad rufous tail. The old model had a raised strip at the eye and the sparse tail mesh lost several bands.

The eye stripe now follows the skull. Reallocating surface samples to the tail keeps separate bars visible. The bird acquires a downward gaze more quickly, inclines its head and holds while the feet stay in place.

**Review the model clip** &nbsp; Perch → watch → perch. The camera moves to the rear for a view of the bars.

**Open checks** &nbsp; The field bird pauses much longer than the short studio cue. The blue shoulder marks are more saturated in the model. The hunting clip supports the order of movements, not impact force or the timing of the game’s prey handling.

### Photographs

* Back and tail bars · [Laughing kookaburra (Dacelo novaeguineae novaeguineae) Hobart 2.jpg](https://commons.wikimedia.org/wiki/File:Laughing_kookaburra_(Dacelo_novaeguineae_novaeguineae)_Hobart_2.jpg) · Charles J Sharp (Sharp Photography, sharpphotography.co.uk) · 23 November 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Perched profile · [Laughing kookaburra (Dacelo novaeguineae novaeguineae) Hobart.jpg](https://commons.wikimedia.org/wiki/File:Laughing_kookaburra_(Dacelo_novaeguineae_novaeguineae)_Hobart.jpg) · Charles J Sharp (Sharp Photography, sharpphotography.co.uk) · 22 November 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

### Video observations

* **0.6–13.3 s** &nbsp; A quick head turn near 1.7 s leads into a long downward look. The tail hangs steadily below the perch. [Laughing Kookaburra Sydney 2023.webm](https://commons.wikimedia.org/wiki/File:Laughing_Kookaburra_Sydney_2023.webm) · Geoffrey Barker · 10 April 2023 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* **2–47 s** &nbsp; The bird waits on a branch, descends to the ground and handles a worm with repeated bill movements before returning to a perch. [Dacelo novaeguineae catching a worm.ogv](https://commons.wikimedia.org/wiki/File:Dacelo_novaeguineae_catching_a_worm.ogv) · JJ Harrison (https://www.jjharrison.com.au/) · 1 December 2010 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

## Licensing and separation

Each Commons entry links to the file history, original title, source and applicable licence. Dates are from the deposit records. The field review uses resized JPEGs and silent copies of the supplied WebM video streams. Each copy is offered under the same linked licence as its source, including the share-alike terms where applicable. The multi-licensed colony photograph uses CC BY-SA 3.0. No endorsement is implied.

Only text observations, identifiers and links are supplied for Getty Images footage. No stock frames, clips, audio or derivatives of those frames are distributed. The duck and possum use linked footage throughout. Source links need internet access. The embedded photos, model clips and six Commons videos in the standalone review run locally. The lab accepts local reference media independently.

No wildlife reference is incorporated into the game, service worker, character textures or lab bundle. The models and animation changes use the existing project code and assets. The playable archive retains the existing asset and Three.js licence records.

## Model cost

The following are isolated WebGL submissions. The support gauge is visible on applicable actions. Mesh bytes exclude textures, driver allocations, the world and JavaScript runtime. All 30 paired captures retained the same triangle counts and calls. Redistributing detail from the kookaburra's raised eye stripe to the tail added 1,584 mesh bytes. No other mesh allocation changed in these views.

| Model | Action | Calls | Submitted triangles | Mesh KiB |
| --- | --- | ---: | ---: | ---: |
| Grey-headed flying fox | Groom | 6 | 18,632 | 840.1 |
| Sulphur-crested cockatoo | Feed | 11 | 15,116 | 980.3 |
| Pacific black duck | Swim | 7 | 13,368 | 763.5 |
| Australian white ibis | Feed | 11 | 14,748 | 634.1 |
| Common brushtail possum | Branch | 15 | 17,424 | 652.4 |
| Eastern water dragon | Bask | 21 | 11,260 | 366.5 |
| Laughing kookaburra | Rear | 13 | 12,126 | 478.0 |

## Combined park rendering on the test host

Paired test of the published Pages files and the private staged files over loopback. Both runs used Playwright Chromium, ANGLE SwiftShader, a fresh browser context, no service worker, Low graphics, 1024 × 768 CSS pixels and a 655 × 491 drawing buffer. The script fixed the random seed and disabled dynamic resolution. For each start location it discarded three frames and measured 12 single-step draws, including a one-pixel readback to wait for the render. Counts are from the last sample of each sequence. Heap is the peak observed JavaScript heap after explicit collection. The animal, ambient activity and camera can still advance. Short runs can vary significantly.

A fresh context reached the started flag in 13.12 s for the published build and 4.61 s for the private build. The second navigation shares an already running browser and potentially cached shaders. Local timings exclude internet latency and cannot show a loading speedup. Pairs below show **published → private**.

| Subject | Draw calls | Submitted triangles | Median draw + readback (ms) | JS heap (MiB) |
| --- | ---: | ---: | ---: | ---: |
| flyingfox | 37 → 37 | 206,318 → 206,318 | 675.3 → 706.8 | 66.9 → 66.9 |
| cockatoo | 142 → 154 | 320,438 → 322,878 | 1055.8 → 985.3 | 68.1 → 67.2 |
| duck | 92 → 104 | 296,085 → 299,021 | 430.6 → 420.5 | 69.2 → 69.1 |
| ibis | 143 → 155 | 320,769 → 323,145 | 395.1 → 381.1 | 70.1 → 70.2 |
| possum | 245 → 242 | 331,576 → 330,176 | 595.1 → 595.4 | 70.6 → 70.6 |
| waterdragon | 55 → 55 | 286,771 → 286,771 | 324.3 → 320.6 | 72.1 → 72.1 |
| kookaburra | 86 → 76 | 325,975 → 322,935 | 1237.2 → 1165.3 | 72.9 → 72.9 |

The moving world added 12 calls in the sampled cockatoo, duck and ibis scenes, while the possum and kookaburra counts fell. Two scenes held steady. Isolated models have the same number of passes and the active background was not frozen, so this experiment cannot identify the source of those differences. The most expensive private sample was the kookaburra view by elapsed time, while the possum view had the most calls. Check foliage overdraw and visible NPC batches there when profiling a hardware device.

The existing performance suite separately measured 31 requestAnimationFrame intervals after warm-up. Its original baseline is the historical project source `73e82d7`. The new lab and game run under temporary storage namespaces. Frame intervals include scheduling, so they differ from the readback measurements above.

| Build and setting | Median (ms) | P95 (ms) | Calls | Triangles | JS heap peak (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original isolated flight | 50.0 | 66.8 | 5 | 16,236 | 8.9 |
| Original combined roost | 400.0 | 750.0 | 32 | 183,692 | 59.5 |
| Private isolated flight | 50.0 | 133.3 | 5 | 18,536 | 9.1 |
| Private combined roost | 483.3 | 583.4 | 37 | 205,529 | 67.6 |

SwiftShader rasterises on the CPU. These intervals miss the hardware targets on this host. They cannot measure physical GPU load, VRAM, thermal behaviour or Safari frame rates. The readback stalls the renderer intentionally. It is unsuitable for predicting normal gameplay FPS. The isolated cost comparison establishes stable draw counts for these specific poses only.


## Validation

* The new `tests/through-wild-eyes-definitive/wildlife-field.mjs` exercises two ibis detail levels, level ground and ±7% slopes bounded to 25 mm. It also checks asymmetric membrane travel, toe and ankle stability, exact deformation replay, crest timing and sustained gaze. The geometry, contact, joint, stride and save migration suites passed.
* The gameplay suite covered all seven species, mode transitions, the river route, social interactions, touch, camera zoom and an embedded frame. The seven tours, film mode layouts, 3D and 2D offline reopen and mobile input scenarios passed.
* The lab exercised 24 rig/detail combinations and 143 action selections. Its comparison against the original project baseline covered 120 angle pairs and two 120-frame sequences. Separate tests covered paired actions, the portable lab, media import and stepping, a sloping grip, wireframe, skeletons and export. The published-versus-private field comparison is a separate set of 30 pairs.
* The staged combined build passed wind, lighting, shade, grass, branch, water, save namespace and warm offline tests. Two tabs held the new worker until activation, preserved the journal and left unrelated caches intact. The isolated vegetation checks also passed.
* Linux Playwright WebKit 26.5 ran both Pages builds locally on Low at 1024 × 768 and 768 × 1024. All seven species rendered without GL errors. The duck swam and took off. Two synthetic touch pointer IDs held stick and primary and released on rotation. The settings panel scrolled. Subtitle and sensitivity settings survived reopening. After the server stopped, an intentional uncached request failed and a fresh navigation restored the saved settings with the worker controlling the page. Playwright's WebKit offline override had returned an internal navigation error, so this check used actual server shutdown.
* A WebKit screenshot with the animation loop paused during rotation showed only the HUD. With rendering active across the resize, the repeated private-build test showed the perched kookaburra in landscape and the duck in flight in portrait. The repeat check verifies contrast in the central scene as well as submitted draw calls and WebGL errors. Both screenshots were also inspected directly.
* The standalone field review passed in offline Chromium. Every photo and pair loaded, every included recording decoded, external sources remained links and the layouts fit 375, 768 and 1024 CSS pixels.
* The staged mobile coverage and sync checks passed for 70 HTML pages, including 58 protected outputs. The repository mobile suite loaded all 58 in portrait and landscape, checked multiple contacts and interruption in standalone and embedded layouts, and completed nine offline reloads. The preview's own offline test is separate. The input adapter checks also passed.

## Integration notes

To reproduce the portable lab in a checkout with the published source available, run the following commands from the review branch. The second command takes the root of a separately staged site with the shared park files. It starts and stops its own loopback server. The lab export requires esbuild. The WebKit check requires Python Playwright, WebKit and Pillow.

```sh
python3 -B tools/twe/wildlife/pack.py /tmp/Wildlife-Lab.html --baseline 2f4e8b2
python3 tests/through-wild-eyes-definitive/wildlife-webkit.py ../field-stage
```

The eight hand-edited runtime files are the seven models under `through-wild-eyes-definitive/js/models/` and `js/ronin-wildlife/fox-motion.js`. The flying fox reuses the existing replay slot. The ibis samples the current support height callback at the projected bill tip. The solver has two bounded iterations and runs only near a ground probe. No scene, camera, control, save, collider, worker or shared vegetation API was added or changed.

The build tool stamps every local import. Resolve semantic changes in the seven models and fox motion first. Preserve any concurrent vegetation changes. Regenerate the import stamps, index and manifest with `python3 tools/twe/definitive.py`. Run `node tests/through-wild-eyes-definitive/wildlife-field.mjs` alongside the suites in [the previous pass](SPECIES-PASS.md). Rebuild the preview using the staging instructions there. The old preview hash comparison applies only to the earlier published version. Keep the generated Definitive folder out of any preview-only public diff.

Targets iPad mini 4; physical-device testing pending. Check iPadOS 15.8.x Safari, Android Chrome and a capable desktop, including a 15-minute thermal run, actual touch interruption, installed offline reopening, device memory and GPU profiling. The target rates remain 30 FPS on supported mobile hardware and 60 FPS on capable devices. Young animals, secondary wildlife, irregular bark, prolonged flight and underwater contact need further dedicated footage. No production approval is implied.

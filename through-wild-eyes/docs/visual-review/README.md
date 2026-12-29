# Through Wild Eyes · Environment review

[Open the eight-page review for phones and tablets (PDF)](Through-Wild-Eyes-Visual-Review.pdf)

The most visible change is the river at dusk. Reflections now follow the approximate canopy footprint, the riverbed affects colour near the bank, and the flying fox reads as a silhouette against the sky reflected in the water. On land the changes are smaller. Inspect the tree tips beside the perch, the base of Old Government House, and the near grass.

The **left** column shows the original scenery. The **right** column shows the beta. Select an image for the original resolution. These are local in-game captures from the same simulated routes. The scene, camera location and quality settings were checked against the [original data](before/views.json) and the [current data](after/views.json).

|Before|After|
|---|---|
|![Cockatoo on the original perch](before/perch.jpg)|![Cockatoo with additional gum sprays](after/perch.jpg)|
|![Old Government House flyover](before/house.jpg)|![Flyover showing roof and lawn](after/house.jpg)|
|![Flying fox hanging at dusk](before/hang.jpg)|![Hanging above the sunset reflection](after/hang.jpg)|
|![Flying fox over grass and water](before/glide.jpg)|![Flying fox above the riverbank](after/glide.jpg)|
|![Duck swimming](before/swim.jpg)|![Duck with reflected canopy](after/swim.jpg)|
|![Duck feeding at the first river patch](before/feed.jpg)|![Duck dabbling at that patch](after/feed.jpg)|
|![Two ducklings following the parent](before/family.jpg)|![Family travelling to the second bed](after/family.jpg)|
|![Low portrait view](before/low.jpg)|![Low portrait view after](after/low.jpg)|

## Measured differences

The Medium view is 864 × 486. The Low view is a 390 × 844 touch viewport using the capped game buffer. The [capture script](../../tests/views.py) uses the controller at 60 simulation steps per second and records fixed poses. The [comparison](../../tests/compare_views.py) checks camera location, movement state, heading, flight values and quality. These images exclude the HUD. Run from the game directory with the repository root served at localhost port 3000.

```sh
python tests/views.py /tmp/twe-review
python tests/compare_views.py /tmp/twe-review
```

|View|Draws before → after|Triangles before → after|
|---|---:|---:|
|Cockatoo perched|33 → 33|125,064 → 129,576|
|House flyover|32 → 32|123,082 → 127,594|
|Flying Fox hanging|27 → 28|93,451 → 103,783|
|Flying Fox gliding|25 → 26|89,927 → 100,229|
|Duck swimming or feeding|26 → 27|93,271 → 103,813|
|Family|29 → 30|103,247 → 114,149|
|Low portrait|24 → 25|76,609 → 79,735|

In the glide frame, compare two 11 × 11 wing patches at (370,229) and (494,229) to the background 40 pixels above. Decode sRGB and compare mean linear luminance with the standard 0.05 offset. Left contrast against grass rose from **1.75:1 to 1.87:1**. Right contrast against the river rose from **1.13:1 to 1.69:1**. The first pass brightened the wing too much over land. The second reduced splash rings and reed density. The third restored a darker membrane and reflected more of the sky. The new silhouette is still subtle on dim screens. These two readings are scene-specific diagnostics.

The new 128 × 128 RGBA texture uses 64 KiB before driver overhead. It is computed locally from the existing terrain and tree positions. Rushes are instanced, culled by distance and direction, and thinned beyond 28 m on mobile. The landing area, water elevation, river width and building locations are unchanged. Low and Medium never render a mirrored scene. The moving reflection is an approximation. The added tufts, gum shoots and underside beams are visual estimates. The riverbank still shows angular terrain edges. See the [movement studies](movement/) for flight and landing, captured before relighting.

A physical daylight and dim-screen playtest is still needed. Check wing visibility, whether the water looks too shiny, whether the reeds distract during landing, and whether the branch obscures the animal during release. The draw counts say nothing about sustained mobile frame rate.

## Regression images

The original [review images](../benchmark/) remain in place. The river shader, canopy and lighting intentionally changed the pixels in all four river comparisons and six of eleven flight comparisons. After inspecting the full set we stored only those ten changes in [reference](reference/). The other five comparisons still use the original files. Frame numbers, tolerances, crop boxes and input sequences are unchanged. The new images await owner review. Use `--original` with visual.py or river.py to reproduce the previous comparison.

# Ronin Lab · The Living Bush art direction

A gum leaf in weathered brass marks the grove. Its taper recurs in the sword flame, the cut of the cloaks and the little blades on an enemy charge. Each region has a different material for the centrepiece. Keep the original title painting and the character portraits as references for faces, costume and colour.

## A sprite at arm’s length

- Paint in orthographic three-quarter view. Feet and contact shadows sit on the same horizontal ground plane. Show the top of the muzzle and shoulder plates. Give paws a visible underside on leaps. No camera foreshortening of collision circles.
- The hero occupies about 65 model pixels from sole to crown, with extra room for crests and weapons. Use a 120 × 112 transparent cell anchored at (60,103). Most enemy cells are 96 × 80 anchored at (48,73). Boss cells are 192 × 176 anchored at (96,164). World size follows the original model, independently of raster size. Pair the longer snouts and beaks with a short near eye and a clear leading edge.
- Light comes from upper left. Eight discrete shades move from plum shadow through a local midtone into a warm rim. Leather uses umber, hammered bronze uses thin honey stripes, fur has broken edges, cloth has broader contiguous folds. Use a one-native-pixel aubergine keyline and a second dark band only at a joint or overlap. White points are reserved for eyes, polished metal, crits and cues. Leave glowing reds and pinks to danger.
- A sword pivots in the gripping paw. Shield fittings, collars and jewellery move with their joint. Read species first, loadout second, evolution third. Avoid extra marks on the face. Test a dark silhouette at the small-phone scale.
- Use eight phases with a planted foot. Idle runs at three frames per second. The reference run uses twelve. Retain fast attack starts and an eased recovery. Sample the remaining swing, cast and dodge timers rather than delaying a strike. Freeze a held pose during ice. Low may skip intermediate samples. Do not pause physics for emphasis.
- Snap the blit anchor, keep image smoothing off for final cells and cap backing pixels. Use broad, low-contrast clumps on terrain. Reserve the inner third of the arena for fighting. Frame it with asymmetric clusters of trees, smaller plants and weathered masonry. Thin the canopy near hazards and actors. Draw urgent indicators on top of the effects pass.
- Inspect the entire 390 × 844 and 844 × 390 view, including button reach. Compare the same seeded moment on both editions and check the subject against bright and dark backgrounds.

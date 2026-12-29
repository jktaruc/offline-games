# Ronin Lab · The Living Bush art direction

A gum leaf in weathered brass marks the grove. Its taper recurs in the sword flame, the cut of the cloaks and the little blades on an enemy charge. Each region has a different material for the centrepiece. Keep the original title painting and the character portraits as references for faces, costume and colour.

## A sprite at arm’s length

- Paint in orthographic three-quarter view. Feet and contact shadows sit on the same horizontal ground plane. Show the top of the muzzle and shoulder plates. Give paws a visible underside on leaps. No camera foreshortening of collision circles.
- The hero occupies about 65 model pixels from sole to crown, with extra room for crests and weapons. Use a 136 × 128 transparent cell anchored at (68,104). Enemy cells are 104 × 88 anchored at (52,74). Boss cells are 192 × 176 anchored at (96,164). World size follows the original model, independently of raster size. Pair the longer snouts and beaks with a short near eye and a clear leading edge.
- Light comes from upper left. Eight discrete shades move from plum shadow through a local midtone into a warm rim. Leather uses umber, hammered bronze uses thin honey stripes, fur has broken edges, cloth has broader contiguous folds. Use a one-native-pixel aubergine keyline and a second dark band only at a joint or overlap. White points are reserved for eyes, polished metal, crits and cues. Leave glowing reds and pinks to danger.
- A sword pivots in the gripping paw. Shield fittings, collars and jewellery move with their joint. Read species first, loadout second, evolution third. Avoid extra marks on the face. Test a dark silhouette at the small-phone scale.
- Use eight phases with a planted foot. Idle runs at three frames per second. Movement uses 9–16 frames per second, based on species. Retain fast attack starts and an eased recovery. Sample the remaining swing, cast and dodge timers rather than delaying a strike. Freeze a held pose during ice. Low may skip intermediate samples. Do not pause physics for emphasis.
- Snap the blit anchor, keep image smoothing off for final cells and cap backing pixels. Use broad, low-contrast clumps on terrain. Reserve the inner third of the arena for fighting. Frame it with asymmetric clusters of trees, smaller plants and weathered masonry. Thin the canopy near hazards and actors. Draw urgent indicators on top of the effects pass.
- Inspect the entire 390 × 844 and 844 × 390 view, including button reach. Compare the same seeded moment on both editions and check the subject against bright and dark backgrounds.

## Building and editing the artwork

The game uses a lazy Canvas 2D atlas. It needs no build step. The source of each actor is its model code in `bush-guardians-v3/`. A standalone transparent PNG export is available for inspection and pixel editing. The runtime does not read back changes to exported PNGs. Update the model or add a named replacement to the frame lookup, register any new files in the worker and bump the preview cache revision.

| File | Responsibility |
| --- | --- |
| `atlas.js` | Integer raster primitives, explicit colour ramps, exterior keyline, pixel snapping and a 156-cell least-recently-used cache |
| `guardians.js` | Stable guardian indices, material and crest rules, poses, planted feet and action timers |
| `fauna.js` | Game enemy keys, attack and movement poses, individual boss parts and damage stages |
| `scenery.js` | Local seeded planting, trees, sandstone, reeds, fungi, glints and occlusion bounds |
| `arenas.js` and `daylight.js` | Region plates, edge extension, route art, fallback generator, a terrain crop, 36 shadow stamps and 48 light textures |
| `draw.js`, `combat.js` and `fx.js` | Camera and depth order, cast art, up to two defeat effects on Low or five on High and Ultra, warning priority and final blows |
| `treasure.js` | Regional chest panels, locks, damage stages, rescue cages and pickup art |
| `village.js` and `living.css` | Inhabitants, shop lighting, foliage, nearby destination labels and shared panel materials |

Retain the v2.11 combat palette in `fightInk`. Keep gold on rewards and crowns, red-pink on threats and pale teal or white on friendly effects. Draw the player's one-pixel light rim and foot pool over attack arcs and warning fills. Give hostile shots the final pass. The 96 walking composites, 128 incoming shot stamps and 24 warning sets have separate limits. Only static art is cached. Hit checks and countdowns stay live.

### Frame definitions

Eight columns in phase order. Guardian rows use right, front and back views. Mirror the side view for left. Keep a 68 ms intermediate front pose on a running reversal. The game samples normal swings over 230 ms, specials over 450 ms, dodges over 190 ms and damage reactions over 220 ms. Recovery uses the last 80 ms of the damage timer. The impact and damage happen on their existing simulation ticks. Quake's first 63 ms show the sword gathering light. The shield and knockback already apply during that visual anticipation.

Low skips alternate pose samples and local glow. High is setting 1 and the default. Ultra is setting 2 and adds local marsh reflections and mist, more debris and larger particle budgets. The exported hero sheets cover the base form plus three evolutions, ten actions and three views. The enemy sheets contain move, ready and rush rows for each applicable stage. Runtime ornaments, shadow effects, alternate skins, elite badges and the cracked beetle state are separate.

From the repository root with Playwright installed, set `CHROMIUM_PATH` if the browser is outside Playwright’s default location.

```sh
node tests/bush-guardians-v3/export.cjs ../living-atlas
node tests/bush-guardians-v3/atlas.cjs ../living-review all
node tests/bush-guardians-v3/visual.cjs bush-guardians-v3 ../living-review all
```

Each PNG's entry in `manifest.json` gives the file, stable model ID, row sequence, cell size and anchor. Draw each frame from (column × cell width, row × cell height). Subtract the scaled anchor from the desired world foot position. Compare the same seed in portrait and landscape. Reject border clipping, broken joints or a missing action cue even if automated tests pass.

### Provenance

Ronin Lab's v2.9 title, portraits, music, existing artwork and mechanics are retained. New hand-authored procedural models and effects were developed with AI coding assistance. The four original landscape paintings were generated with OpenAI ImageGen for this project. No commercial game images were used as inputs. Each 1374 × 1145 source was converted to lossless WebP. A pixel comparison returned zero changed pixels for all four. Screenshots show rendered gameplay. Nunito and its licence remain in the game directory.

| Plate | Motif | SHA-256 prefix |
| --- | --- | --- |
| grove.webp | Brass gum leaves, wattle, hollows and carved stone | ab0d693442a98b19 |
| range.webp | Dry creek, sun seal and eroded red stone | e1da03c4fda7dd0d |
| marsh.webp | Water seal, lily pads and paperbark banks | da313c999bbd09a3 |
| vale.webp | Broken moon, crystals and corrupted gum roots | db427ac2b0467873 |

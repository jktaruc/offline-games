# Provenance
Use original pixel drawings and generated sheets with reproducible sources in art/. No external game art. RoninMobileInput comes from this repository. Phaser is MIT licensed. Jersey 10 is an open font from the Fontsource distribution under SIL OFL 1.1.

All actor contours, colour palettes, frame cycles and background details are authored for this game in art/*.py. Pillow rasterizes the drawings, including seeded foliage and paving detail. There are no remote assets. The font license ships as FONT-LICENSE.txt.

Run `python art/street.py` for the street tiles, storefront lettering using Pillow's bundled Aileron typeface, and neighbours. The melody and chirps are original Web Audio synthesis from src/audio.ts.

The distributed engine license is reproduced in PHASER-LICENSE.md.

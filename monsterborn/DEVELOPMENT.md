# Greenmire playtest notes

Development follows the acceptance goals in ROADMAP.md. Each numbered entry records the implemented increment. Browser checks use Python Playwright, headless Chromium and isolated local storage. Run `python -u tests/journey.py` for repeatable encounters and `python -u tests/playtest.py` for the opening campaign and offline release upgrade. Screenshots go to captures. The scenario harness uses in-memory state setup for later content and genuine mouse, touch and keyboard input. Human acceptance, balance and physical phone performance remain open.

## 2 · Match world lighting and sprite motion to the campaign

Corrected inverted daylight, scaled evolved animals and shadows, tied higher-form animation to movement, and fixed weapon mirroring. Removed the public chapter guide, hid undiscovered gear and later forms, and kept the art previews and preview save at ?dev=1. Checked the title, a new campaign and resume at both sizes and inspected paired walking and attack frames across eight locations. Original sheets and collision data remain intact.

## 3 · Add committed strikes and optional field discoveries

Melee impacts now follow the swing. Predators, armoured enemies, ranged parties and orcs commit to a direction before release. Wounded boars retreat, slimes flee and Ash scouts flank. The camp, gallery, stone and bog iron reward exploration once. Both browser sizes passed discovery and reload, wind-up evasion and delayed player damage. A late dodge deliberately missed the window in the first test. Retesting used the visible wind-up. Review group difficulty in person.

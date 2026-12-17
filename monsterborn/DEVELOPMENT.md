# Greenmire playtest notes

Development follows the acceptance goals in ROADMAP.md. Each numbered entry records the implemented increment. Browser checks use Python Playwright, headless Chromium and isolated local storage. Run `python -u tests/journey.py` for repeatable encounters and `python -u tests/playtest.py` for the opening campaign and offline release upgrade. Screenshots go to captures. The scenario harness uses in-memory state setup for later content and genuine mouse, touch and keyboard input. Human acceptance, balance and physical phone performance remain open.

## 2 · Match world lighting and sprite motion to the campaign

Corrected inverted daylight, scaled evolved animals and shadows, tied higher-form animation to movement, and fixed weapon mirroring. Removed the public chapter guide, hid undiscovered gear and later forms, and kept the art previews and preview save at ?dev=1. Checked the title, a new campaign and resume at both sizes and inspected paired walking and attack frames across eight locations. Original sheets and collision data remain intact.

## 3 · Add committed strikes and optional field discoveries

Melee impacts now follow the swing. Predators, armoured enemies, ranged parties and orcs commit to a direction before release. Wounded boars retreat, slimes flee and Ash scouts flank. The camp, gallery, stone and bog iron reward exploration once. Both browser sizes passed discovery and reload, wind-up evasion and delayed player damage. A late dodge deliberately missed the window in the first test. Retesting used the visible wind-up. Review group difficulty in person.

## 4 · Reward behaviour and specialist evolution

All existing forms and trial thresholds remain available. Survival with weapons, skill impacts and knowledge, stealth and rescue unlock four alternative traits. Equip one on an evolved character. Each tier-three form can choose permanent mastery at level 18 through its matching deed. Mastery excludes the crown, retains the original skill and strengthens it. Tested an original Elder rite, Berserker mastery, Shaman focus and persistent stats on desktop and touch. Full organic progression and every combination of traits still need balancing.

## 5 · Give companions memories and field duties

The snared wolf near the northwestern tents can be freed with food, shelter or authority. Trust and temperament govern retreats and dangerous assignments. Local work grants experience, scouting reveals the trail, patrols maintain the totem, and only nearby companions gain kill experience. Tested rescue, naming, a refused hunt, food, gathering, experience and save identity on both layouts. The management controls use the existing Followers tab. Individual companion story arcs remain limited.

## 6 · Negotiate and contest the borderlands

Ash Hollow, North Pack, Reed Kin and Mire Clan have independent trust, terms and outpost stores. Banners or Ssarak offer trade, treaties and demands backed by authority. Traditional boss naming stays available through victory. Tested Ash trade, loyalty, finite stores, resupply accounting and conquest persistence on both layouts. The conquest scenario forces the final damage event. The other chiefs use their existing combat encounters. Frontier ownership is local to outposts.

## 7 · Let Eastford choose peace or retaliation

The east road now has a trader, farmer and watch. Trade and repairs improve standing, while theft and tribute bring hunters. Supply trade, winter relief and a treaty can replace mandatory human kills, raids and the final siege. Existing hostile quests remain. Tested commerce, a peaceful winter, a seeded final negotiation, campaign completion and a caravan raid on both layouts. A neutral knight correctly ignored the old hostile test, which now uses a hunter. Eastford characters reuse the human atlas. An interrupted siege restarts after a short delay.

## 8 · Put settlement choices at the farm and forge

After the first expansion, stock meals, welcome families within bed limits, feed a temporary watch, send allied supplies and invest in permanent equipment. Camp production uses the existing workers and active play clock. Verified meals, beds, watch damage reduction, blade upgrades and reload at both sizes. The original building and defence loop remains available. Human playtesting should check prices and pacing.

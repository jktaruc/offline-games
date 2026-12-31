# Visual Overhaul · Combined local playtest

**Build f62a5994d7 · 31 December 2026 · local only.** This is the combined two-species checkpoint. The older integration notes describe their own earlier builds. The playable animals are the sulphur-crested cockatoo and grey-headed flying-fox. Work on the other five remains on hold.

## Source history

| Input | Source revision | Playable build |
| --- | --- | --- |
| Original Visual Overhaul in jktaruc/offline-games | `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490` | `ffbb1ae271` |
| Family Integration package, including Living Wild, new rigs, expressions and family animations | `1d681ab5b50ef32bdbc7432e2b439def01e226f7` | `136e52a9a4` |
| Browser playtest on the local gameplay branch | `c4bbedad4417d97215c9973728d460636811d74d` | `fadc0a5b34` |
| Combined game and browser tests on local/visual-family-browser | `ec6e5ba9d13721d40ff2e621803237939d234bf5` | `f62a5994d7` |

The last two revisions belong to an isolated local history with a snapshot of the relevant source paths. Use the patches to move between trees. This history has no GitHub remote. The original two working copies remain separate. The family source patch was applied first, and a fresh build matched all 182 files in its preview. The overlapping game imports were reconciled before bringing across the browser fixes. The existing family rigs, expression cues, meal animations and nest logic remain intact. The two new game modules handle input layout and assisted landing.

## What to check in play

- Enable optional altitude buttons. Steer, flap, climb and descend with either hand. Cancel a gesture and rotate the screen. The held actions should release and the tips should follow your chosen hand.
- In Free Roam or Survival, open Menu → Field guide → Family flight. Choose the nearest stop and fly to it. With landing assistance on, approach the marked tree from the front. The player still steers and lands. Share the meal and lead the companions home. Check that the returning pair receives credit and a simultaneous Social level-up leaves the homecoming text readable.
- After the return the route card disappears. The message keeps its own position until it fades. The short-screen layout accounts for the Vision row, the minimap and the large text setting. The temporary prompt yields to the message on the smallest screens.
- The cockatoo can reach and walk on the Home Range roof. The flying-fox tracker switches to another gum in Night Foraging. Look and Sniff are available when the next chapter begins.

## Compatibility and limits

The usual builder produces 88 game modules and four game assets. The shared park files are byte-identical to the family package at park build `a67140162f`. The Visual Overhaul cache is `twe-visual-overhaul-f62a5994d7-input2`. The save key remains `twe-visual-overhaul-save`, schema 5. Both records and settings passed a baseline → combined → baseline fixture. A local origin has separate browser storage from GitHub Pages.

All 81 Node checks passed. Browser testing on the low preset used Chromium with SwiftShader and headless WebKit on Linux. The final build passed 36 Chromium mobile checks, 25 WebKit mobile checks, 24 message layouts, and 12 session scenarios. The combined story, career and tour checks used assisted positioning and accelerated steps. See the packaged playtest notes for the exact coverage by version. Real iPhone and iPad testing, thermal behaviour, sustained frame rate, unrestricted free flight and player difficulty remain open.

To return to either previous version, reopen its separate local checkout and rebuild into a fresh directory. Leave hosted storage and caches alone. Nothing in this handoff requires a publish step.

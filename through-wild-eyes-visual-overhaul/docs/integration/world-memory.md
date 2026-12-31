# World memory

**Visual Overhaul · cockatoo and grey-headed flying-fox**

## How to play

In Free Roam, call a scout or visit a feeding area yourself. Finish a meal, share a portion or wait for the scout to eat. Open **Menu → Field guide → World memory**. Select **Revisit** to start a family flight to a known patch. Select **Try nearby** when the original patch has moved. The game checks for a usable spot of the same food type within 90 metres. When no match exists, choose another area or ask your scout to search.

Cockatoos can remember lawns and gum nuts. Flying-foxes can remember flowering gums and figs. Return to the roost or camp with the companion to record a homecoming. The next family flight can use that tree again if it remains accessible. A paused flight keeps its progress until you resume or forget it.

Enable **Time flows in Free Roam** to let food replenish and warnings fade. Survival runs advance time on their own. Closing the tab never adds elapsed game hours. The existing calendar seed can still move resources between sessions.

## Persistence

- The existing schema 5 profile stores one optional version 1 record under each supported animal’s wild.memory. Clearing a profile also clears its memories. Legacy profiles keep their previous route, family links, bonds and pending flight. History begins with new observations.
- Each record contains up to eight recent food stops, six recent warnings, six companions, a family home and an elapsed game-hour counter. Locations use food type and coordinates rounded to 0.1 m. Names are resolved from species, role and generation. Counts saturate at 999. A future record version is left alone.
- Personal feeding, sharing and a scout’s successful forage count separately. Food is ranked by portions observed with a recency weight. Forming a pair or simply opening the menu earns nothing. The household log and existing trust milestones keep their original rules.
- Nearby warnings of the same type coalesce within 32 m. Repeated alerts within one game hour do not count again. A warning can influence a scout search, the guide and family suggestions for 24 hours of play. A safe meal there clears it. An old warning never blocks the last usable option. A live disturbance, inaccessible branch, exhausted node or closed tree prevents a revisit.
- Free Roam saves remaining portions and the next renewal time for remembered natural foods. At initial load, only an exact, active match can inherit missing portions. When a layout changes, replacement nodes have their own stock. Survival, Story, Career, Daily and Sandbox retain their existing placement rules. No run resumes from memory alone.
- Only manual Free Roam and Survival produce observations. Pauses, photos, benchmarks and autopilot suspend learning and aging. There are no new storage keys or timers that write on each tick. Ordinary save, import, export and storage error handling still apply.

## Verification

Run the Visual Overhaul tests, including wild-memory.test.mjs and wild-menu.test.mjs. The browser pilot accepts --manual --scout --memory for a family flight, a scout search and a reload followed by a fresh return flight. Its --logic option skips in-flight WebGL draw submission on software renderers. Exercise touch, offline reopening and physical devices separately.

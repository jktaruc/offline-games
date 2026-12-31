# Dynamic encounters

Visual Overhaul only. Free Roam and Survival use the existing cockatoo residents Banksia and Sprig and the flying-fox residents Acacia and Dew. No new animal rigs or terrain are loaded. No additional listeners or touch areas appear over the game.

## Starting and leaving

Open **Menu → Field guide → Nearby encounters** after manual play has begun. Choose a live invitation or **Listen for the next encounter** when the family is quiet. Listening waits up to 95 simulation seconds and joins the next available event. The existing suggestion settings govern unsolicited hints. A hint alone never changes an itinerary or the Call button. Tap the objective to leave, or use **Leave encounter** inside the guide. This releases the marker, resumes the residents’ ordinary behaviour and returns the action button to its usual role.

## What can happen

| Encounter | Conditions | Player choice and result |
| --- | --- | --- |
| A lone call | The pair separate by more than 9 m on an outward flight, or 18 m if helped before. The player is within 100 m of the young animal. | Answer within 55 m of the family tree and stay within 35 m for the actual reunion. Both need to reach their own grips. |
| A contested meal | The residents head to a safe seed patch or flowering gum. | Once the adult lands, Yield within 18 m to give one portion. Alternatively land and eat. Leaving some food helps trust. Taking the last portion costs trust and the adult avoids the site when choosing another meal. |
| A tired wing | A family has actually brought food home, is resting, and the player is within 90 m. | Perch or hang within 30 m. Tap Guard and stay there for six uninterrupted simulation seconds. Taking off resets the watch. |
| A return visit | Both neighbours trust the player. The family is nearby, the player has settled on a different tree and a free grip can be found. | The youngster flies to a real grip. Stay there and tap Greet once it arrives. The young animal lingers briefly before flying home. |

The four encounters are opportunities, with no fixed story order. Each has a 90-second cooldown after resolution in that session. Joining a scene is optional. A 115-second timeout prevents a stalled flight holding the action button indefinitely. The player’s scout, guided route, lesson, family trip and rescue retain priority. Storms, urgent needs and closures can end an encounter. Pausing freezes the simulation. Other modes and species never schedule encounters.

A visit uses the existing third-person family camera on a branch. A temporary side view separates a visitor directly in front of or behind the player. The normal bark and trunk checks remain active. Reduced motion, dragging, manual zoom and other lenses bypass this adjustment. The game does not save or write back an adjusted angle.

## Save and resource rules

The existing schema 5 and Visual Overhaul storage key stay in place. Each animal can gain an optional wild.encounters record with v 1 and up to six recent outcome codes in newest-first order. Unknown outcomes are ignored. A future record version is left intact. Active flights, markers, branch IDs, timers and in-progress invitations are transient. The existing neighbours record owns trust, prior assistance and avoided patches.

Yield calls the normal portion and habitat memory functions once. It gives the player no meal, skill or Life Story credit. Pickup is separate from the return, so the final portion can reach the family after the resource is depleted. Feeding normally goes through the existing player feed event. Passive residents never take marked portions for an encounter. Neither listening nor skipping spends food. Visits and helping do not advance a practice or campaign generation.

## Local verification

Build a fresh staging directory with the repository's Visual Overhaul builder. Run the scoped Node suite from the repository root. The browser pilot requires Python Playwright, a matching browser installation and Pillow for WebKit readback. TWE_CHROMIUM may point to a local Chromium executable. Use separate evidence directories that do not exist yet.

```bash
d=through-wild-eyes-visual-overhaul
python3 tools/twe/build_visual_living.py --out ../encounters-preview
node --test --test-concurrency=3 tests/$d/*.test.mjs $d/tests/{animal-rigs,cockatoo-expressions,fox-expressions,family-motion}.mjs
python3 tests/$d/browser/encounters.py ../encounters-preview ../phone --reuse-reflection --offline
python3 tests/$d/browser/encounters.py ../encounters-preview ../tablet --reuse-reflection --webkit --tablet --painted
```

The pilot uses Low graphics, a calm-weather selection, a 30 Hz stepped simulation, synthetic flight-stick input and touch actions. Screenshots cover selected frames. Physical iOS, Android and installed PWA performance still need device testing.

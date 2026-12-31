# Living Families

This gameplay update belongs to Through Wild Eyes Visual Overhaul. The existing wildlife models, park, accessibility settings and other playable species keep their previous implementation. The cockatoo and grey-headed flying-fox use the same combined rules in manual Free Roam and Survival.

## One food supply

A parent sharing, a first solo meal, a scout finding food and a visible flock eating all use the habitat rules. Three missing portions slow lawn recovery. A flock cannot take the portion intended for an active lesson or a guided visit. Background trips of grown animals and the neighbouring family continue to simulate eating without spending player food. Only the player eating from separate flowering gums earns the ordinary pollen reward. The scripted storm rescue cannot trigger a second natural harvest. Time skips require a safe branch in Free Roam with needs off, no active lesson or youngster leading, and no pending storm search, guide or family flight. Pausing a search keeps its state while allowing a previously saved family flight to resume.

## Character and food choices

A stable name determines a compact profile in `wild-character.js`. Existing social cues, flight spacing and rescue confidence still use that profile. Bold explorers prefer new, well-stocked stops. Shy flyers usually stay close to home. Cautious flyers prefer familiar, well-stocked stops. Playful companions favour meals close enough to share. A youngster accompanied by its own young gives safety and shorter distances more weight than novelty. Neighbour parents avoid recovering lawns and can check a warned patch before letting a youngster join. These are game behaviours. They do not represent measured species traits.

The Field guide explains the habits, names the close companion’s suggested option and keeps the player in control. Wattle and Nectar use the same scoring rules for ordinary scouting. Their special lead flights still look for a new lawn or seasonal food. Flight checks take precedence over preference. Raw positions, indexes, animation state and live objects are never saved as personality data.

## Learning a second route

The original lesson stays in `wild.growth.patch`. A lost or heavily grazed stop can make the first solo flight use another suitable site. An independent youngster chooses from safe alternatives and can lead a player to a second stop on request. Fig considers the feeding season and fresh blossom. Pip prefers short quiet trips. A youngster checks a changed route again during flight. If no safe alternate exists, an independent flyer returns home or waits without claiming a successful trip. The player can stop following at any time.

The existing v1 growth record accepts an optional `reserve` after an actual feeding visit. A selected destination alone cannot teach the alternative. The key must match the animal’s diet and differ from the original lesson. A remembered route must still exist, have food and allow a safe landing. A recovering original site becomes eligible again. A saved growth record is local to the same species, generation and practice status. The taught route remains the one available to pass down in Life Story. The reserve does not replace it. A reload restores the known stop, not a mid-air chase. The existing schema 5 key and service worker scope are unchanged.

The update adds no online dependency. The offline build includes the three additional gameplay modules and uses the existing versioned cache. Generated files are produced with the repository’s Visual Overhaul builder. The package also contains the original scenario notes and scripts to reproduce the new checks.

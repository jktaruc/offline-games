# Through Wild Eyes

**One park. Many lives. See the world differently.**

[Play the beta](https://jktaruc.github.io/offline-games/through-wild-eyes-beta/) · [Watch 37 seconds of gameplay](docs/beta-scenes/through-wild-eyes.mp4) · [Controls](docs/CONTROLS.md) · [Your save](docs/BETA_SAVES.md) · [Release notes](docs/BETA_NOTES.md) · [Phase reports](docs/BETA_RELEASE.md) · [Testing](docs/BETA_QA.md)

Start with **Living World → Cockatoo**. Look around, push off your branch and release to glide. Watch where the flock drops through the canopy. You can follow it to breakfast or take a longer flight of your own.

| Choose a life | First thing to try | Later in Life Story |
| --- | --- | --- |
| [Cockatoo](docs/beta-scenes/phone-cockatoo.jpg) | Crack seeds and call to a flock | Bring food to a chick and lead its first flight |
| [Flying Fox](docs/beta-scenes/phone-fox.jpg) | Drop from a branch at dusk and carry pollen between blossoms | Nurse a pup and guide it to the roost |
| [Duck](docs/beta-scenes/phone-duck.jpg) | Paddle to the plants and dabble | Wait for both ducklings, show them where to feed and lead them to cover |

All three animals can play each mode. The locations of feeding patches, roosts and wildlife encounters are game interpretations of a mapped landscape.

* **Living World** introduces the controls as you play. Each animal keeps its own needs and discoveries. Time stops while you're away.
* **Free Roam** lets you explore without hunger, deadlines or required goals. Tap **Call** (E) to invite two [cockatoos](docs/beta-scenes/together-cockatoo.jpg) or [flying foxes](docs/beta-scenes/together-fox.jpg) onto your branch. They fly with you and return when you **Perch** or **Hang**. As Duck, tap **Dabble** near plants for two ducklings of your own. Watch other families pass on the river and walkers cross the bridge. Switch to dusk in Pause to see flying foxes foraging in the trees.
* **Life Story** takes you through growing up and raising young. Finish a story to continue as a descendant.
* **Survival** keeps a separate streak for every animal and difficulty. Find food, drink and reach shelter. Watch for heat, wind and visitors. Relaxed disables health loss.
* **Adventures** offers shorter routes. Finish one to change your next journey. Duck has River Explorer, Finding Breakfast, Family Crossing and Safe Waters.

## Playing offline

Open Settings while online and wait for **Ready offline**. Keep site data and export your journal before clearing storage. This preview has its own save and worker. You can [copy a production backup into it](docs/BETA_SAVES.md). The original game remains separate.

For older tablets set **Graphics → Low** before choosing an animal. A compatible WebGL 1 or 2 context is required for 3D. An accessible map link is available if the graphics check fails. Targets iPad mini 4; physical-device testing pending.

## Development

Serve the repository root with `python3 -m http.server 3000 --bind 127.0.0.1`. The source directory on the development branch is `through-wild-eyes/`. Use a disposable browser profile for local testing. The published beta runs in `through-wild-eyes-beta/` with the same sibling world files. Stage it with [the release tool](tests/release.py) as described in the save guide. Do not merge the source directory over production.

[Design and prototype audit](docs/GAME_DESIGN_DOCUMENT.md) · [Species](docs/SPECIES_DESIGN.md) · [Movement](docs/MOVEMENT_ARCHITECTURE.md) · [Simulation](docs/WILDLIFE_SIMULATION.md) · [Credits and asset rights](docs/ASSET_MANIFEST.md) · [Performance](docs/MOBILE_PERFORMANCE_BUDGET.md) · [Roadmap](docs/DEVELOPMENT_ROADMAP.md) · [Original beta audit](docs/BETA_POLISH_BASELINE.md) · [Visual review](docs/BETA_POLISH.md)

# Beta saves and offline updates

## Copy a game into the beta

1. In the published game open Journal and select **Export save**. Keep the original file.
2. In the beta choose Journal → Import save. Choose the JSON file, then confirm replacement. The entire beta journal is replaced. There is no merge.
3. Check the three journal tabs and your story or difficulty, then play. The beta never reads or writes the published game's save key.

The beta uses `through-wild-eyes-beta.v2` on the preview path. Production uses `through-wild-eyes.v2`. The V2 park passport and other games have separate keys. A beta export includes Duck journeys and route variations which older releases do not understand. Keep the original production backup and avoid importing beta exports back into older games.

The v2 envelope and v1 world journal and adventure containers remain. New fields are optional. A pre-Duck export starts an empty Duck journal. A Duck that only played Living World or Free Roam keeps swim distance, family milestone, sites, meals and splashdowns. New Duck runs start separately. A pre-variation flight resumes its original route. Survival stores each animal and each intensity independently. Story progress is checkpointed per objective. A flight reopens at the last safe branch or water location. Following ducklings regroup there. Free Roam keeps preferences and discoveries without locking a player to a saved flight.

Backups are limited to 128 KiB. Unknown versions, malformed data and changes made by another tab block replacement. When storage is denied or full, export before closing the page. Browsers can evict local data. No cloud sync is provided.

## Offline and updates

Use Settings to check download status before disconnecting. A partial texture download allows simpler rendering. Retry after reconnecting. The linked Explorer map is a separate app with its own offline requirements.

Each worker verifies the SHA-256 content of every downloaded file against a manifest made from the release tree. All required files must pass before installation. Texture failures are reported separately. A version query is just a link identifier. Only caches for this preview scope can be removed. If an update is waiting, close other beta tabs and choose **Save and update** in Settings. The game checks the save, requests activation, reloads once and consumes a one-use restart request. If no tabs remain, the browser may activate the waiting build on its own.

Maintainers should run `python tests/release.py` after any change to a shipped file, followed by `python tests/release.py --check`. Stage only the web files with `--stage /path/to/worktree/through-wild-eyes-beta` after checking the sibling V2 assets match. Never merge the development directory over the original game.

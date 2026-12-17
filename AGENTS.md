# Repository instructions for Codex

These instructions apply to all Codex sessions and agents working in this repository.

## Publish game updates

Deployment is part of the definition of done for game implementation tasks. Automatically publish completed, tested updates to [GitHub Pages](https://jktaruc.github.io/offline-games/) without waiting for a separate upload request.

1. Run the relevant tests and any required build before publishing. Smoke-test the changed behavior in the affected games. Never deploy unfinished experiments or untested changes. If a test or build fails, fix the failure and rerun the checks before deploying.
2. Commit only the intended changes and push them. Respect branch protections, required checks, reviews, and pull request rules. If a PR is required, open it and merge it once the requirements are met. Otherwise, a fast-forward push to `main` is sufficient.
3. Use the existing GitHub Pages **pages build and deployment** workflow triggered by updates to `main`. Track the run for the resulting commit on `main`. Where possible, confirm it succeeds and check that each live game loads with the expected change.
4. Always include a clickable live link for each updated game in the final response. Use its actual path and the deployed commit hash as a cache-busting query parameter, e.g. `https://jktaruc.github.io/offline-games/<game>/?v=<deployed-sha>`. For the game catalog, use `https://jktaruc.github.io/offline-games/?v=<deployed-sha>`.

Report the tests run and the deployment status. If publishing is blocked or verification is incomplete, explain what remains and label any link accordingly. Never claim an unpublished update is live.

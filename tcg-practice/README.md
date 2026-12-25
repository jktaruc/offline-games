# Ronin Lab · Ronin Duel

An original solo practice game for touch screens. Open **How to play** (the book icon) for the full rules. The only supported format is Ronin Duel. Its IDs, abilities, balance and restrictions belong to this game. There is no third-party catalogue or tournament compatibility.

## Development

The checked-in files are the production build. No dependencies run in the game. From the repository root, serve the static files with `python3 -m http.server 8770 --bind 127.0.0.1` and open `http://127.0.0.1:8770/tcg-practice/`. Target Safari 15 and iOS 15. No WebGL, audio, server logic, accounts, third-party requests or background polling.

- `engine.mjs` owns state and deterministic shuffle order. Pass the same seed, starting seat, lists and ordered actions for a replay. Call `legal` and `step` for either side. Life is assigned after both opening decisions. Focus expires on the owner's next refresh. Attack strength is locked when declared.
- `policy.mjs` receives the acting seat’s copied view and legal moves only. The opponent hand is represented by a count. Neither draw order nor face-down Life is available. Styles affect move scoring.
- `cards.mjs` maps 32 allies and two Leaders to the original illustrated sheets. The art, including the playmat, was generated for this build. `decks.mjs` validates one Leader and exactly 50 same-colour allies with up to four per ID. For paste, put quantity and ID on each line, including the Leader. Export a preset for an example. Invalid lists stay in the import dialog.
- The match, deck library, setup and preferences use separate local storage entries under `ronin-tcg-1/`. Each match embeds both deck lists. If storage is unavailable, keep the tab open. The offline worker uses only its explicit URLs and its own cache prefix. Increment its revision whenever an asset changes.

## Checks

Run `node tests/tcg-practice.mjs` for rules, policies, imports and seeded matches. With the server above and the Playwright setup from the repository's mobile tests, run `node tests/tcg-table.cjs` for touch, editing, offline recovery and iframe startup. Also run the repository checks in AGENTS.md. Set TCG_SCREENSHOTS to an existing directory for setup and builder captures.

To check parsing with esbuild, use `esbuild tcg-practice/app.mjs tcg-practice/sw.js shared/ronin-mobile-input.js --bundle --target=ios15,safari15 --outdir=../scratch/compat`. The shared touch runtime is inlined by the repository sync script. Clipboard export falls back to manual selection and copying. Loss of service workers disables warm offline startup. WebKit automation cannot establish real-device performance.

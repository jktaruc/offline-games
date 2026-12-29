#!/usr/bin/env python3
"""Require an explicit touch classification for every tracked HTML page."""
import json
from pathlib import Path
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]

# Exact paths only: a new page alongside one of these is still checked.
NON_PLAYABLE = {
    "archive.html": "release catalogue",
    "bellflower/index.html": "private package installer; not the game",
    "greed-and-graves-18/balance.html": "balance report",
    "greed-and-graves-19/balance.html": "balance report",
    "index.html": "game catalogue",
    "ipad/index.html": "game catalogue",
    "pagawa/index.html": "marketplace preview",
    "stillwater/index.offline.html": "offline fallback screen",
    "tools/v3/eucalypt/gen.html": "asset generation tool",
    "tools/v3/index.template.html": "build template",
}

# These Vite inputs inject the shared adapter and feed registered public output.
BUILD_INPUTS = {
    "bantay-and-me/client/index.html": (
        "bantay-and-me/index.html", "bantay-and-me/client/vite.config.ts"
    ),
    "claw-kingdom/play.html": ("claw-kingdom/index.html", "claw-kingdom/vite.config.ts"),
}


def main():
    tracked = subprocess.check_output(
        ["git", "ls-files", "--cached", "-z"], cwd=ROOT
    ).decode().split("\0")
    pages = {path for path in tracked if Path(path).suffix.lower() in {".htm", ".html"}}
    registered = set(json.loads((ROOT / "tools/mobile-touch-targets.json").read_text()))
    other = set(NON_PLAYABLE) | set(BUILD_INPUTS)
    problems = []
    for path in sorted(pages - registered - other):
        problems.append(f"{path}: missing mobile-touch registration. Register the playable page "
                        "or document why it is not a playable entry point.")
    for path in sorted((registered | other) - pages):
        problems.append(f"{path}: stale mobile-touch classification (not tracked).")
    for path in sorted(registered & other):
        problems.append(f"{path}: classified twice.")
    for path, (output, config) in BUILD_INPUTS.items():
        config_file = ROOT / config
        source = config_file.read_text() if config_file.is_file() else ""
        if output not in registered or not all(
            marker in source for marker in
            (output, "shared/ronin-mobile-input.js", "ronin-touch-config")
        ):
            problems.append(f"{path}: build input must inject shared touch protection "
                            f"for registered output {output}.")
    if problems:
        print("\n".join(problems), file=sys.stderr)
        return 1
    print(f"Classified {len(pages)} HTML pages: {len(registered)} protected outputs, "
          f"{len(BUILD_INPUTS)} build inputs, {len(NON_PLAYABLE)} non-game pages.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

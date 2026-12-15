#!/bin/sh
set -eu
cd "$(dirname "$0")"
out=greed-and-graves-19-itch.zip
# New archive each time so removed files never linger from a previous run.
work=$(mktemp -d)
trap 'rm -f "$work/game.zip"; rmdir "$work"' EXIT
zip -q -X "$work/game.zip" index.html sw.js CREDITS.md CHANGELOG.md balance.html evidence/*.csv
unzip -tq "$work/game.zip"
unzip -p "$work/game.zip" index.html | cmp - index.html
mv "$work/game.zip" "$out"

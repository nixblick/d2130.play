#!/usr/bin/env bash
# Baut eine feste Fassung in einen eigenen Ordner und liefert sie aus.
# Änderungen am Code erreichen ein laufendes Spiel nicht, erst der nächste Aufruf baut neu.
set -euo pipefail
cd "$(dirname "$0")/.."
ordner="${XDG_CACHE_HOME:-$HOME/.cache}/d2130.game/$(date +%Y%m%d-%H%M%S)"
npx vite build --logLevel warn --outDir "$ordner" --emptyOutDir
# Nur die drei neuesten Fassungen aufheben, und jede, aus der gerade noch gespielt wird
find "$(dirname "$ordner")" -mindepth 1 -maxdepth 1 -type d -name '20*-*' | sort -r | tail -n +4 | while read -r alt; do
  pgrep -f -- "--outDir $alt" >/dev/null || rm -rf -- "$alt"
done
# Zwei Fassungen nebeneinander sind gewollt, jede hat ihren Ordner. Denselben Port verhindert --strictPort
exec npx vite preview --bypass-lock --host 127.0.0.1 --port "${1:-5130}" --strictPort --outDir "$ordner"

#!/usr/bin/env bash
# Records kage's own terminal output for the hero example, in both languages.
# The landing renders these files as they are; never edit them by hand, re-run this instead:
#   (cd ../kage && go build -o kagectl ./cmd/kagectl) && scripts/gen-terminal.sh
# The one change: kagectl prints the machine's hostname on its first line; it is replaced by
# "homelab" so the published page carries the example's name and not the build machine's.
set -euo pipefail
cd "$(dirname "$0")/.."
KAGE=${KAGE:-../kage/kagectl}
mkdir -p src/terminal
host=$(hostname)
for lang in en es; do
  out="src/terminal/homelab.$lang.txt"
  tmp=$(mktemp)
  # kagectl exits 0 with findings and 1 on an error; pipefail makes an error stop the script.
  "$KAGE" scan --no-color --lang "$lang" -f src/examples/homelab.yml > "$tmp"
  # Plain string match, so a hostname with regex characters is replaced literally.
  awk -v host=" · $host · " 'NR == 1 { i = index($0, host); if (i) $0 = substr($0, 1, i - 1) " · homelab · " substr($0, i + length(host)) } { print }' "$tmp" > "$out"
  rm -f "$tmp"
  head -1 "$out"
done

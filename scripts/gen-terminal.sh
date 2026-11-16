#!/usr/bin/env bash
# Records kage's own terminal output for the hero example, in both languages.
# The landing renders these files as they are; never edit them by hand, re-run this instead:
#   (cd ../kage && go build -o kage ./cmd/kage) && scripts/gen-terminal.sh
# The one change: kage prints the machine's hostname on its first line; it is replaced by
# "homelab" so the published page carries the example's name and not the build machine's.
set -euo pipefail
cd "$(dirname "$0")/.."
KAGE=${KAGE:-../kage/kage}
mkdir -p src/terminal
host=$(hostname)
for lang in en es; do
  "$KAGE" scan --no-color --lang "$lang" -f src/examples/homelab.yml \
    | sed "1s/ · ${host} · / · homelab · /" > "src/terminal/homelab.$lang.txt" || true
  # kage exits non-zero when it finds problems; an empty file means it did not run.
  [ -s "src/terminal/homelab.$lang.txt" ] || { echo "gen-terminal: kage produced no output ($lang)" >&2; exit 1; }
  head -1 "src/terminal/homelab.$lang.txt"
done

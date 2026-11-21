#!/usr/bin/env bash
# Records what kage itself says about every parity fixture. Needs the kagectl binary:
#   (cd ../kage && go build -o kagectl ./cmd/kagectl)
set -euo pipefail
cd "$(dirname "$0")/.."
KAGE=${KAGE:-../kage/kagectl}
{
  echo '{'
  first=1
  for f in test/parity/*.yml; do
    name=$(basename "$f" .yml)
    out=$("$KAGE" scan --file "$f" --json --lang en | jq -c '{score, grade, warnings: ((.warnings // []) | length), findings: [.findings[] | {rule, service, allowed}]}')
    [ $first -eq 1 ] || echo ','
    first=0
    printf '  "%s": %s' "$name" "$out"
  done
  echo
  echo '}'
} > test/parity/expected.json
echo "gen-parity: $(ls test/parity/*.yml | wc -l) fixtures"

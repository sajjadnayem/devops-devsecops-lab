#!/usr/bin/env bash
# Counts 5xx responses in a gateway log, by status and path.
# Usage: errors-5xx.sh [-t PERCENT] [FILE]     without FILE it reads standard input
# Exit:  0 below the limit, 1 limit reached, 2 the check itself failed
set -euo pipefail

fail() {
  echo "${0##*/}: $1" >&2
  exit 2
}

limit=5
while getopts 't:' option; do
  case "$option" in
    t) limit="$OPTARG" ;;
    *) fail "usage: [-t PERCENT] [FILE]" ;;
  esac
done
shift $((OPTIND - 1))
[[ "$limit" =~ ^[1-9][0-9]*$ ]] || fail "the limit must be a whole number from 1"

file="${1:--}"
[[ "$file" == "-" || -r "$file" ]] || fail "cannot read $file"

# Lines that are not JSON, such as nginx error messages, are skipped
rows=$(cat -- "$file" | jq -rR 'fromjson? | objects | select(.status) | [.status, .path] | @tsv')
[[ -n "$rows" ]] || fail "no requests found in the log"

errors=$(awk -F'\t' '$1 >= 500' <<< "$rows")
total=$(wc -l <<< "$rows")
count=$(grep -c . <<< "$errors" || true)
percent=$(awk -v e="$count" -v t="$total" 'BEGIN { printf "%.1f", 100 * e / t }')

echo "Requests: $total, 5xx: $count ($percent%), limit: $limit%"
if (( count > 0 )); then
  sort <<< "$errors" | uniq -c | sort -rn
fi

if (( count * 100 >= limit * total )); then
  exit 1
fi

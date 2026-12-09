#!/usr/bin/env bash
# Prints the CHANGELOG.md entry of version X.Y.Z as plain text for the Store's
# "What's new in this version" (spec 008, R5.1, R5.3; design §7).
# Fails if the entry is missing or longer than the Store allows (1500 characters).
#   packaging/store-notes.sh 1.5.0 [CHANGELOG.md]
set -euo pipefail
VERSION="${1:?usage: store-notes.sh X.Y.Z [CHANGELOG.md]}"
CHANGELOG="${2:-$(dirname "$0")/../CHANGELOG.md}"
MAX=1500

TEXT="$(
  awk -v v="$VERSION" '
    index($0, "## [" v "]") == 1 { on = 1; next }
    on && /^## / { exit }
    on { print }
  ' "$CHANGELOG" |
  sed -E \
    -e 's/\[([^]]*)\]\([^)]*\)/\1/g' \
    -e 's/\*\*([^*]*)\*\*/\1/g' \
    -e 's/(^|[^*])\*([^*]+)\*/\1\2/g' \
    -e 's/`([^`]*)`/\1/g' \
    -e 's/^- /• /' \
    -e 's/^#+ +//' |
  sed -e '/./,$!d' | sed -e ':a' -e '/^\n*$/{$d;N;ba' -e '}'
)"

[ -n "$TEXT" ] || { echo "CHANGELOG has no '## [$VERSION]' entry" >&2; exit 1; }
LEN=$(printf '%s' "$TEXT" | wc -m | tr -d ' ')
[ "$LEN" -le "$MAX" ] || { echo "The $VERSION entry is $LEN characters as plain text; the Store allows $MAX" >&2; exit 1; }
printf '%s\n' "$TEXT"

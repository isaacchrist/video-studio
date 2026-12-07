#!/usr/bin/env bash
# Read another codebase through git without touching anyone's working copy.
#   scripts/source.sh <name>                 clone or refresh sources/<name> from sources.txt
#   scripts/source.sh add <name> <url> [br]  register a new codebase, then clone it
#   scripts/source.sh list                   show registered codebases
# Each source is a shallow clone the studio owns, so refreshing it is always safe.
set -euo pipefail
cd "$(dirname "$0")/.."
REG=sources.txt
if [ "${1:-}" = list ]; then grep -v '^\s*#' "$REG" | grep .; exit; fi
if [ "${1:-}" = add ]; then
  [ $# -ge 3 ] || { echo "usage: $0 add <name> <url> [branch]"; exit 1; }
  grep -q "^$2 " "$REG" && { echo "$2 is already registered"; exit 1; }
  echo "$2 $3 ${4:-}" >> "$REG"; shift
fi
NAME="${1:?usage: $0 <name> | add <name> <url> [branch] | list}"
read -r _ URL BR < <(grep "^$NAME " "$REG") || { echo "unknown source: $NAME (see $REG)"; exit 1; }
DIR="sources/$NAME"
if [ -d "$DIR/.git" ]; then
  B="${BR:-$(git -C "$DIR" rev-parse --abbrev-ref HEAD)}"
  git -C "$DIR" fetch -q --depth 1 origin "$B"
  git -C "$DIR" reset -q --hard FETCH_HEAD
else
  mkdir -p sources
  git clone -q --depth 1 ${BR:+--branch "$BR"} "$URL" "$DIR"
fi
echo "$DIR @ $(git -C "$DIR" log -1 --format='%h %cs %s' | cut -c1-80)"

#!/usr/bin/env bash
# Scratch voiceover for a short (macOS `say`), for timing only. Replace with the Spitch take.
# Usage: scripts/shorts-scratch-vo.sh <name> <out.mp3>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
name="$1"; out="$2"
text=$(python3 -c "import json,sys; print(' [[slnc 380]] '.join(json.load(open('$ROOT/src/shorts/scripts.json'))[sys.argv[1]]))" "$name")
tmp=$(mktemp -d)
say -v Samantha -r 168 -o "$tmp/vo.aiff" "$text"
ffmpeg -loglevel error -y -i "$tmp/vo.aiff" -ar 48000 -b:a 192k "$out"
rm -rf "$tmp"

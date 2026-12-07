#!/usr/bin/env bash
# Build a contact sheet of a video so you can map footage → scenes by eye.
# Tile (row r, col c) is at roughly (r*cols + c) * seconds_per_frame seconds.
#
# Usage: scripts/contact-sheet.sh <video> [seconds_per_frame=5] [cols=8] [out.png]
set -euo pipefail

VID="${1:?usage: contact-sheet.sh <video> [spf=5] [cols=8] [out.png]}"
SPF="${2:-5}"
COLS="${3:-8}"
OUT="${4:-contact-sheet.png}"

DUR="$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$VID")"
ROWS="$(python3 -c "import math; print(max(1, math.ceil($DUR / $SPF / $COLS)))")"

ffmpeg -y -i "$VID" -vf "fps=1/$SPF,scale=320:-1,tile=${COLS}x${ROWS}" \
  -frames:v 1 -q:v 3 "$OUT" -loglevel error

echo "→ $OUT  (1 frame / ${SPF}s · ${COLS} cols × ${ROWS} rows)"
echo "   tile (row r, col c, 0-indexed) ≈ (r*${COLS} + c) * ${SPF}s into the video"
